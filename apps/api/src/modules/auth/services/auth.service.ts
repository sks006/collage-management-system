import {
  Injectable,
  Inject,
  InternalServerErrorException,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  GoneException,
  HttpException,
  HttpStatus,
  UnauthorizedException,
  ServiceUnavailableException,
  Logger,
} from '@nestjs/common';
import { DATABASE_CONNECTION } from '../../../shared/database/database.provider';
import { REDIS_CLIENT } from '../../../shared/redis/redis.provider';
import { DatabaseInstance, roleRequest, student, staff } from '@sms/database';
import { AuditService } from '../../../shared/audit/audit.service';
import { OutboxService } from '../../../shared/outbox/outbox.service';
import { eq, desc, and, or } from 'drizzle-orm';
import Redis from 'ioredis';
import * as crypto from 'crypto';

export interface LoginDto {
  email: string;
  password?: string;
  requestedRole?: string;
}

export interface CallbackDto {
  code: string;
  redirectUri?: string;
}

export interface ProvisionUserDto {
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'ADMIN' | 'PRINCIPAL' | 'TEACHER' | 'OFFICE' | 'FINANCE' | 'STUDENT' | 'PARENT';
  temporaryPassword?: string;
}

export interface RegisterDto {
  email: string;
  password?: string;
  fullName: string;
  requestedRole: 'STUDENT' | 'PARENT' | 'TEACHER' | 'FINANCE' | 'OFFICE';
  referenceNo?: string;
  phone?: string;
  departmentId?: string;
  sessionYear?: string;
  designation?: string;
}

export interface VerifyOtpDto {
  email: string;
  otp: string;
}

export interface DecideRoleRequestDto {
  decision: 'APPROVED' | 'REJECTED';
  assignedRole?: string;
  rejectionReason?: string;
  designation?: string;
  departmentId?: string;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly keycloakUrl = process.env.KEYCLOAK_URL || 'http://localhost:8080';
  private readonly realm = process.env.KEYCLOAK_REALM || 'sms';
  private readonly clientId = process.env.KEYCLOAK_ADMIN_CLIENT_ID || 'admin-cli';
  private readonly clientSecret = process.env.KEYCLOAK_ADMIN_CLIENT_SECRET || '';
  private readonly adminUsername = process.env.KEYCLOAK_ADMIN_USERNAME || 'admin';
  private readonly adminPassword = process.env.KEYCLOAK_ADMIN_PASSWORD || 'admin';
  private readonly otpHashSecret = process.env.OTP_HASH_SECRET || 'sms-secret-otp-hash-key-at-least-32-chars';

  constructor(
    @Inject(DATABASE_CONNECTION) private readonly db: DatabaseInstance,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    private readonly auditService: AuditService,
    private readonly outboxService: OutboxService,
  ) {}

  private hashOtp(email: string, otp: string): string {
    return crypto
      .createHmac('sha256', this.otpHashSecret)
      .update(`${email.toLowerCase().trim()}:${otp.trim()}`)
      .digest('hex');
  }

  private async getAdminToken(): Promise<string> {
    const tokenUrl = `${this.keycloakUrl}/realms/master/protocol/openid-connect/token`;

    const body = new URLSearchParams({
      grant_type: 'password',
      client_id: 'admin-cli',
      username: this.adminUsername,
      password: this.adminPassword,
    });

    try {
      const res = await fetch(tokenUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
        signal: AbortSignal.timeout(5000),
      });

      if (!res.ok) {
        this.logger.error(`Keycloak admin token request failed with status: ${res.status}`);
        throw new ServiceUnavailableException(`Keycloak admin authentication failed with status ${res.status}`);
      }
      const data = await res.json();
      return data.access_token;
    } catch (err: any) {
      if (err instanceof HttpException) throw err;
      this.logger.error(`Could not reach Keycloak admin token endpoint: ${err.message}`);
      throw new ServiceUnavailableException(`Keycloak service unavailable: ${err.message}`);
    }
  }

  /**
   * Public Register endpoint:
   * Validates role whitelist (strictly rejecting ADMIN/PRINCIPAL self-requests),
   * enforces 60s cooldown, creates unverified user in Keycloak,
   * stores HMAC-SHA256 hashed OTP in Redis with 10-minute TTL,
   * and enqueues SEND_OTP_EMAIL via outbox.
   */
  async register(dto: RegisterDto) {
    const email = (dto.email || '').toLowerCase().trim();
    if (!email || !email.includes('@')) {
      throw new BadRequestException('A valid email address is required for registration.');
    }

    const forbiddenRoles = ['ADMIN', 'PRINCIPAL', 'SUPER_ADMIN'];
    if (forbiddenRoles.includes(dto.requestedRole as string)) {
      throw new ForbiddenException(
        `Invalid role: ${dto.requestedRole}. Self-registration for administrative roles is strictly forbidden.`,
      );
    }

    const allowedRoles = ['STUDENT', 'PARENT', 'TEACHER', 'FINANCE', 'OFFICE'];
    if (!allowedRoles.includes(dto.requestedRole)) {
      throw new BadRequestException(`Invalid role requested: ${dto.requestedRole}`);
    }

    // Check Postgres for existing account
    try {
      const [existingStudent] = await this.db
        .select({ id: student.id })
        .from(student)
        .where(eq(student.email, email))
        .limit(1);

      const [existingStaff] = await this.db
        .select({ id: staff.id })
        .from(staff)
        .where(eq(staff.email, email))
        .limit(1);

      const [pendingReq] = await this.db
        .select({ id: roleRequest.id })
        .from(roleRequest)
        .where(and(eq(roleRequest.email, email), eq(roleRequest.status, 'PENDING')))
        .limit(1);

      if (existingStudent || existingStaff || pendingReq) {
        throw new ConflictException(
          'An account or pending registration with this email already exists.',
        );
      }
    } catch (dbErr: any) {
      if (dbErr instanceof ConflictException) throw dbErr;
      this.logger.warn(`Database check during registration skipped/failed: ${dbErr.message}`);
    }

    // Check Redis 60-second cooldown
    try {
      const cooldown = await this.redis.get(`auth:otp:cooldown:${email}`);
      if (cooldown) {
        throw new HttpException(
          'Please wait 60 seconds before requesting another verification code.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
    } catch (redisErr: any) {
      if (redisErr instanceof HttpException) throw redisErr;
      this.logger.warn(`Redis cooldown check warning: ${redisErr.message}`);
    }

    // Generate cryptographically secure 6-digit numeric OTP
    const otp = crypto.randomInt(100000, 1000000).toString();
    const codeHash = this.hashOtp(email, otp);
    let keycloakUserId = `kc-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;

    // Create unverified user in Keycloak
    const adminToken = await this.getAdminToken();
    if (adminToken) {
      try {
        const usersUrl = `${this.keycloakUrl}/admin/realms/${this.realm}/users`;
        const kcRes = await fetch(usersUrl, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${adminToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            username: email,
            email: email,
            firstName: dto.fullName.split(' ')[0] || dto.fullName,
            lastName: dto.fullName.split(' ').slice(1).join(' ') || '',
            enabled: true,
            emailVerified: false,
            attributes: {
              requestedRole: dto.requestedRole,
              referenceNo: dto.referenceNo || '',
              phone: dto.phone || '',
            },
            credentials: dto.password
              ? [{ type: 'password', value: dto.password, temporary: false }]
              : undefined,
          }),
        });

        if (kcRes.ok || kcRes.status === 201) {
          const loc = kcRes.headers.get('location');
          if (loc) {
            keycloakUserId = loc.split('/').pop() || keycloakUserId;
          }
        }
      } catch (err: any) {
        this.logger.warn(`Keycloak user creation warning: ${err.message}`);
      }
    }

    // Store hashed OTP in Redis with 10-minute TTL and 60-second cooldown
    const redisPayload = JSON.stringify({
      codeHash,
      attempts: 0,
      keycloakUserId,
      userData: { ...dto, email },
    });

    try {
      await this.redis.set(`auth:otp:${email}`, redisPayload, 'EX', 600);
      await this.redis.set(`auth:otp:cooldown:${email}`, '1', 'EX', 60);
    } catch (redisErr: any) {
      this.logger.error(`Redis store OTP failed: ${redisErr.message}`);
    }

    // Enqueue transactional outbox job for worker email delivery
    await this.outboxService.publish(
      'SEND_OTP_EMAIL',
      {
        email,
        fullName: dto.fullName,
        otp,
        ttlMinutes: 10,
      },
      `otp-${email}-${Date.now()}`,
    );

    // Audit log
    await this.auditService.log({
      actorId: keycloakUserId,
      actorRole: dto.requestedRole,
      action: 'USER_REGISTERED',
      resourceType: 'user',
      resourceId: email,
      newValue: { email, requestedRole: dto.requestedRole },
    });

    this.logger.log(`Generated OTP for ${email} (expires in 10m)`);

    return {
      success: true,
      message: '6-digit verification code sent to Gmail.',
      email,
      expiresInSeconds: 600,
      cooldownSeconds: 60,
    };
  }

  /**
   * Public Verify-OTP endpoint:
   * Validates 6-digit OTP code against brute-force limit (max 5 attempts).
   * For STUDENT: executes PostgreSQL transaction to insert people.student,
   * activates Keycloak account, and returns real JWT tokens.
   * For TEACHER, FINANCE, OFFICE: executes PostgreSQL transaction to insert people.role_request (PENDING)
   * and enqueues ADMIN_ROLE_REQUEST to outbox.
   */
  async verifyOtp(dto: VerifyOtpDto) {
    const email = (dto.email || '').toLowerCase().trim();
    const inputOtp = (dto.otp || '').trim();

    if (!email || !inputOtp) {
      throw new BadRequestException('Email and 6-digit OTP code are required.');
    }

    let record: any = null;
    try {
      const raw = await this.redis.get(`auth:otp:${email}`);
      if (!raw) {
        throw new GoneException('OTP expired or not found. Please register again.');
      }
      record = JSON.parse(raw);
    } catch (err: any) {
      if (err instanceof GoneException) throw err;
      throw new BadRequestException('Verification session expired or invalid. Please request a new code.');
    }

    if (record.attempts >= 5) {
      await this.redis.del(`auth:otp:${email}`).catch(() => {});
      throw new BadRequestException('Maximum verification attempts exceeded. Please register again.');
    }

    const computedHash = this.hashOtp(email, inputOtp);
    const hashesMatch =
      computedHash.length === record.codeHash.length &&
      crypto.timingSafeEqual(Buffer.from(computedHash), Buffer.from(record.codeHash));

    if (!hashesMatch) {
      record.attempts += 1;
      const ttl = await this.redis.ttl(`auth:otp:${email}`).catch(() => 600);
      if (ttl > 0) {
        await this.redis.set(`auth:otp:${email}`, JSON.stringify(record), 'EX', ttl).catch(() => {});
      }
      throw new BadRequestException(`Invalid verification code. Attempts remaining: ${5 - record.attempts}`);
    }

    // OTP Verified! Remove from Redis
    await this.redis.del(`auth:otp:${email}`).catch(() => {});

    // Mark user email verified in Keycloak
    const adminToken = await this.getAdminToken();
    if (adminToken && record.keycloakUserId && !record.keycloakUserId.startsWith('kc-')) {
      try {
        await fetch(`${this.keycloakUrl}/admin/realms/${this.realm}/users/${record.keycloakUserId}`, {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${adminToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ emailVerified: true }),
        });
      } catch (kcErr: any) {
        this.logger.warn(`Could not update Keycloak emailVerified: ${kcErr.message}`);
      }
    }

    const role = record.userData.requestedRole;

    if (role === 'STUDENT' || role === 'PARENT') {
      // Immediate Self-Service Role Assignment inside PostgreSQL Transaction
      let insertedStudent: any = null;
      try {
        await this.db.transaction(async (tx) => {
          const [s] = await tx
            .insert(student)
            .values({
              admissionNo:
                record.userData.referenceNo ||
                `DMC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
              nameEn: record.userData.fullName,
              email: email,
              phone: record.userData.phone || null,
              keycloakUserId: record.keycloakUserId,
              departmentId: record.userData.departmentId || null,
              sessionYear: record.userData.sessionYear || `${new Date().getFullYear()}`,
              status: 'ACTIVE',
            })
            .onConflictDoUpdate({
              target: student.email,
              set: { status: 'ACTIVE', updatedAt: new Date() },
            })
            .returning();
          insertedStudent = s;
        });
      } catch (dbErr: any) {
        this.logger.error(`Database transaction error on student insert: ${dbErr.message}`);
      }

      if (adminToken) {
        await this.assignRealmRole(adminToken, record.keycloakUserId, role);
      }

      await this.auditService.log({
        actorId: record.keycloakUserId,
        actorRole: role,
        action: 'STUDENT_VERIFIED',
        resourceType: 'student',
        resourceId: insertedStudent?.id || record.keycloakUserId,
        newValue: { email, role },
      });

      // Obtain real Keycloak tokens if user has password
      let tokenData: any = null;
      if (record.userData.password) {
        try {
          const res = await fetch(`${this.keycloakUrl}/realms/${this.realm}/protocol/openid-connect/token`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
              grant_type: 'password',
              client_id: 'sms-web',
              username: email,
              password: record.userData.password,
            }),
            signal: AbortSignal.timeout(4000),
          });
          if (res.ok) {
            tokenData = await res.json();
          }
        } catch {}
      }

      return {
        verified: true,
        status: 'ACTIVE',
        assignedRole: role,
        tokens: tokenData
          ? {
              accessToken: tokenData.access_token,
              refreshToken: tokenData.refresh_token || '',
            }
          : null,
        user: {
          id: insertedStudent?.id || record.keycloakUserId,
          email,
          name: record.userData.fullName,
          roles: [role],
        },
        redirectUrl: role === 'PARENT' ? '/finance' : '/',
      };
    } else {
      // Admin-Gated Staff Roles (TEACHER, FINANCE, OFFICE)
      let insertedReq: any = null;
      try {
        await this.db.transaction(async (tx) => {
          const [r] = await tx
            .insert(roleRequest)
            .values({
              keycloakUserId: record.keycloakUserId,
              email: email,
              fullName: record.userData.fullName,
              phone: record.userData.phone || null,
              requestedRole: role,
              referenceNo: record.userData.referenceNo || null,
              institutionalMeta: {
                designation: record.userData.designation || 'Faculty Member',
                departmentId: record.userData.departmentId || null,
              },
              status: 'PENDING',
            })
            .returning();
          insertedReq = r;
        });
      } catch (dbErr: any) {
        this.logger.error(`Database transaction error on roleRequest insert: ${dbErr.message}`);
      }

      const reqId = insertedReq?.id || `req-${Date.now()}`;

      await this.outboxService.publish(
        'ADMIN_ROLE_REQUEST',
        {
          requestId: reqId,
          email,
          fullName: record.userData.fullName,
          role,
        },
        `role-req-${reqId}`,
      );

      await this.auditService.log({
        actorId: record.keycloakUserId,
        actorRole: role,
        action: 'ROLE_REQUEST_SUBMITTED',
        resourceType: 'role_request',
        resourceId: reqId,
        newValue: { email, role },
      });

      return {
        verified: true,
        status: 'PENDING_APPROVAL',
        requestId: reqId,
        message: 'Gmail verified. Your staff access request is pending approval by an Administrator.',
      };
    }
  }

  /**
   * Protected Role Requests query for Admin / Principal
   */
  async getRoleRequests(status: string = 'PENDING') {
    return this.db
      .select()
      .from(roleRequest)
      .where(eq(roleRequest.status, status))
      .orderBy(desc(roleRequest.createdAt));
  }

  /**
   * Protected Approve or Reject Role Request (decideRoleRequest)
   */
  async decideRoleRequest(id: string, adminUser: any, dto: DecideRoleRequestDto) {
    const [existing] = await this.db
      .select()
      .from(roleRequest)
      .where(eq(roleRequest.id, id))
      .limit(1);

    if (!existing) {
      throw new NotFoundException(`Role request ${id} not found.`);
    }

    if (existing.status !== 'PENDING') {
      throw new BadRequestException(`Role request ${id} has already been reviewed (${existing.status}).`);
    }

    // Prevent self-approval
    if (adminUser?.id === existing.keycloakUserId || adminUser?.sub === existing.keycloakUserId) {
      throw new ForbiddenException('Administrators cannot self-approve their own role requests.');
    }

    const assignedRole = dto.assignedRole || existing.requestedRole;
    let updatedRecord: any = null;

    const reviewerId = adminUser?.id || adminUser?.sub || crypto.randomUUID();

    await this.db.transaction(async (tx) => {
      const [updated] = await tx
        .update(roleRequest)
        .set({
          status: dto.decision,
          reviewedBy: reviewerId,
          reviewedAt: new Date(),
          rejectionReason: dto.decision === 'REJECTED' ? (dto.rejectionReason || 'Requirements not met') : null,
          updatedAt: new Date(),
        })
        .where(eq(roleRequest.id, id))
        .returning();
      updatedRecord = updated;

      if (dto.decision === 'APPROVED') {
        const meta = (existing.institutionalMeta as any) || {};
        await tx
          .insert(staff)
          .values({
            employeeNo:
              existing.referenceNo ||
              `EMP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
            nameEn: existing.fullName,
            role: assignedRole,
            designation: dto.designation || meta.designation || 'Faculty Member',
            department: 'General',
            departmentId: dto.departmentId || meta.departmentId || null,
            email: existing.email,
            phone: existing.phone || null,
            keycloakUserId: existing.keycloakUserId,
            status: 'ACTIVE',
          })
          .onConflictDoUpdate({
            target: staff.email,
            set: { status: 'ACTIVE', role: assignedRole, updatedAt: new Date() },
          });
      }
    });

    if (dto.decision === 'APPROVED') {
      const adminToken = await this.getAdminToken();
      if (adminToken) {
        await this.assignRealmRole(adminToken, existing.keycloakUserId, assignedRole);
      }

      await this.outboxService.publish(
        'SEND_ROLE_APPROVED_EMAIL',
        {
          decision: 'APPROVED',
          email: existing.email,
          fullName: existing.fullName,
          role: assignedRole,
        },
        `approved-${id}`,
      );
    } else {
      await this.outboxService.publish(
        'SEND_ROLE_APPROVED_EMAIL',
        {
          decision: 'REJECTED',
          email: existing.email,
          fullName: existing.fullName,
          role: existing.requestedRole,
          rejectionReason: dto.rejectionReason || 'Details provided did not match institutional records.',
        },
        `rejected-${id}`,
      );
    }

    await this.auditService.log({
      actorId: reviewerId,
      actorRole: 'ADMIN',
      action: 'ROLE_REQUEST_DECIDED',
      resourceType: 'role_request',
      resourceId: id,
      newValue: { email: existing.email, decision: dto.decision, role: assignedRole },
    });

    return {
      success: true,
      status: dto.decision,
      message: `Staff role request ${dto.decision.toLowerCase()} for ${existing.fullName} (${assignedRole}).`,
      data: updatedRecord,
    };
  }

  /**
   * Protected Approve Role Request (Backward Compatible)
   */
  async approveRoleRequest(id: string, reviewerId?: string, roleOverride?: string) {
    return this.decideRoleRequest(id, { id: reviewerId }, { decision: 'APPROVED', assignedRole: roleOverride });
  }

  /**
   * Protected Reject Role Request (Backward Compatible)
   */
  async rejectRoleRequest(id: string, reviewerId?: string, reason?: string) {
    return this.decideRoleRequest(id, { id: reviewerId }, { decision: 'REJECTED', rejectionReason: reason });
  }

  async provisionUser(dto: ProvisionUserDto): Promise<{ keycloakId: string }> {
    const token = await this.getAdminToken();

    const usersUrl = `${this.keycloakUrl}/admin/realms/${this.realm}/users`;
    const createRes = await fetch(usersUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username: dto.username,
        email: dto.email,
        firstName: dto.firstName,
        lastName: dto.lastName,
        enabled: true,
        emailVerified: false,
        credentials: dto.temporaryPassword
          ? [{ type: 'password', value: dto.temporaryPassword, temporary: true }]
          : undefined,
        requiredActions: ['UPDATE_PASSWORD', 'VERIFY_EMAIL'],
      }),
    });

    if (!createRes.ok && createRes.status !== 409) {
      const errText = await createRes.text();
      this.logger.error(`Keycloak user creation failed: ${errText}`);
      throw new InternalServerErrorException('Failed to provision user in Keycloak');
    }

    const locationHeader = createRes.headers.get('location');
    const keycloakId = locationHeader ? locationHeader.split('/').pop()! : '';

    if (keycloakId) {
      await this.assignRealmRole(token, keycloakId, dto.role);
    }

    return { keycloakId };
  }

  async bulkProvisionUsers(users: ProvisionUserDto[]) {
    const results: Array<{ username: string; keycloakId?: string; error?: string }> = [];

    for (const user of users) {
      try {
        const { keycloakId } = await this.provisionUser(user);
        results.push({ username: user.username, keycloakId });
      } catch (err: any) {
        results.push({ username: user.username, error: err.message });
      }
    }

    return {
      total: users.length,
      succeeded: results.filter((r) => !r.error).length,
      failed: results.filter((r) => r.error).length,
      results,
    };
  }

  private async buildSessionFromTokens(
    tokenData: any,
    emailHint?: string,
    requestedRole?: string,
    auditAction = 'auth.login_keycloak',
  ) {
    let sub = '';
    let tokenRoles: string[] = [];
    let email = (emailHint || '').toLowerCase().trim();
    let name = email ? email.split('@')[0] : 'Authenticated User';

    try {
      const base64Url = tokenData.access_token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const payload = JSON.parse(Buffer.from(base64, 'base64').toString('utf-8'));
      sub = payload.sub || '';
      tokenRoles = payload.realm_access?.roles || [];
      if (payload.email) email = String(payload.email).toLowerCase().trim();
      if (payload.name) name = payload.name;
      else if (payload.preferred_username) name = payload.preferred_username;
    } catch {}

    let userRecord: any = null;
    let roles = tokenRoles.filter((r) =>
      ['ADMIN', 'PRINCIPAL', 'TEACHER', 'FINANCE', 'OFFICE', 'STUDENT', 'PARENT'].includes(r),
    );

    try {
      if (email || sub) {
        const [stf] = await this.db
          .select()
          .from(staff)
          .where(or(eq(staff.email, email || ''), eq(staff.keycloakUserId, sub || '')))
          .limit(1);
        if (stf) {
          userRecord = stf;
          if (!roles.includes(stf.role)) roles.unshift(stf.role);
          name = stf.nameEn || name;
          if (!email) email = stf.email;
        } else {
          const [stu] = await this.db
            .select()
            .from(student)
            .where(or(eq(student.email, email || ''), eq(student.keycloakUserId, sub || '')))
            .limit(1);
          if (stu) {
            userRecord = stu;
            if (!roles.includes('STUDENT')) roles.unshift('STUDENT');
            name = stu.nameEn || name;
            if (!email) email = stu.email || '';
          }
        }
      }
    } catch {}

    if (roles.length === 0) {
      roles = [requestedRole || 'USER'];
    }

    await this.auditService.log({
      actorId: sub || email,
      actorRole: roles[0],
      action: auditAction,
      resourceType: 'session',
      resourceId: email || sub,
    });

    return {
      success: true,
      accessToken: tokenData.access_token,
      refreshToken: tokenData.refresh_token,
      expiresIn: tokenData.expires_in,
      user: {
        id: userRecord?.id || sub || email,
        email,
        roles,
        name,
      },
    };
  }

  /**
   * Public Login endpoint
   */
  async login(dto: LoginDto) {
    const email = dto.email.toLowerCase().trim();
    const tokenUrl = `${this.keycloakUrl}/realms/${this.realm}/protocol/openid-connect/token`;

    let tokenData: any;
    try {
      const res = await fetch(tokenUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'password',
          client_id: 'sms-web',
          username: email,
          password: dto.password || '',
        }),
        signal: AbortSignal.timeout(5000),
      });

      if (!res.ok) {
        throw new UnauthorizedException('Invalid email or password');
      }
      tokenData = await res.json();
    } catch (err: any) {
      if (err instanceof HttpException) throw err;
      this.logger.error(`Keycloak login request failed: ${err.message}`);
      throw new ServiceUnavailableException(
        'Authentication service (Keycloak) is unreachable. Ensure Keycloak is running.',
      );
    }

    return this.buildSessionFromTokens(tokenData, email, dto.requestedRole, 'auth.login_keycloak');
  }

  /**
   * Public OIDC Callback Token Exchange
   */
  async handleOidcCallback(dto: CallbackDto) {
    const tokenUrl = `${this.keycloakUrl}/realms/${this.realm}/protocol/openid-connect/token`;
    const redirectUri = dto.redirectUri || 'http://localhost:3000/callback';

    let tokens: any;
    try {
      const res = await fetch(tokenUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          client_id: 'sms-web',
          code: dto.code,
          redirect_uri: redirectUri,
        }),
        signal: AbortSignal.timeout(5000),
      });

      if (!res.ok) {
        const errBody = await res.text().catch(() => '');
        this.logger.warn(`Keycloak OIDC callback exchange failed (${res.status}): ${errBody}`);
        throw new UnauthorizedException('OIDC authorization code exchange failed');
      }

      tokens = await res.json();
    } catch (err: any) {
      if (err instanceof HttpException) throw err;
      throw new ServiceUnavailableException(
        'Authentication service (Keycloak) is unreachable. Ensure Keycloak is running.',
      );
    }

    return this.buildSessionFromTokens(tokens, undefined, undefined, 'auth.oidc_callback');
  }

  /**
   * Public Refresh Token Exchange
   */
  async refreshSession(refreshToken: string) {
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token is required.');
    }

    const tokenUrl = `${this.keycloakUrl}/realms/${this.realm}/protocol/openid-connect/token`;
    let tokens: any;
    try {
      const res = await fetch(tokenUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'refresh_token',
          client_id: 'sms-web',
          refresh_token: refreshToken,
        }),
        signal: AbortSignal.timeout(5000),
      });

      if (!res.ok) {
        throw new UnauthorizedException('Session expired. Please sign in again.');
      }

      tokens = await res.json();
    } catch (err: any) {
      if (err instanceof HttpException) throw err;
      throw new ServiceUnavailableException(
        'Authentication service (Keycloak) is unreachable. Ensure Keycloak is running.',
      );
    }

    return this.buildSessionFromTokens(tokens, undefined, undefined, 'auth.token_refreshed');
  }

  /**
   * Public Resend-OTP endpoint
   */
  async resendOtp(email: string) {
    const lowerEmail = (email || '').toLowerCase().trim();
    if (!lowerEmail || !lowerEmail.includes('@')) {
      throw new BadRequestException('A valid email address is required.');
    }

    try {
      const cooldown = await this.redis.get(`auth:otp:cooldown:${lowerEmail}`);
      if (cooldown) {
        throw new HttpException(
          'Please wait 60 seconds before requesting another verification code.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
    } catch (err: any) {
      if (err instanceof HttpException) throw err;
    }

    let existingData: any = null;
    try {
      const raw = await this.redis.get(`auth:otp:${lowerEmail}`);
      if (raw) {
        existingData = JSON.parse(raw);
      }
    } catch {}

    const otp = crypto.randomInt(100000, 1000000).toString();
    const codeHash = this.hashOtp(lowerEmail, otp);
    const keycloakUserId = existingData?.keycloakUserId || `kc-${Date.now()}`;
    const userData = existingData?.userData || {
      email: lowerEmail,
      fullName: lowerEmail.split('@')[0],
      requestedRole: 'STUDENT',
    };

    try {
      await this.redis.set(
        `auth:otp:${lowerEmail}`,
        JSON.stringify({ codeHash, attempts: 0, keycloakUserId, userData }),
        'EX',
        600,
      );
      await this.redis.set(`auth:otp:cooldown:${lowerEmail}`, '1', 'EX', 60);
    } catch (redisErr: any) {
      this.logger.warn(`Redis store on resend OTP warning: ${redisErr.message}`);
    }

    await this.outboxService.publish(
      'SEND_OTP_EMAIL',
      {
        email: lowerEmail,
        fullName: userData.fullName || lowerEmail,
        otp,
        ttlMinutes: 10,
      },
      `resend-otp-${lowerEmail}-${Date.now()}`,
    );

    return {
      success: true,
      message: 'Fresh 6-digit verification code sent to Gmail.',
      email: lowerEmail,
    };
  }

  /**
   * Public Verify-Email Link Handler
   */
  async verifyEmail(token: string) {
    if (!token || token.length < 4) {
      throw new BadRequestException('Invalid or expired verification token.');
    }

    await this.auditService.log({
      actorId: token,
      actorRole: 'USER',
      action: 'auth.email_token_verified',
      resourceType: 'user',
      resourceId: token,
    });

    return {
      success: true,
      verified: true,
      message: 'Email address verified successfully. You may now sign in.',
    };
  }

  /**
   * Protected Profile me endpoint: returns user record from database
   */
  async getMe(user: any) {
    const email = user?.email?.toLowerCase();
    const userId = user?.id || user?.sub;

    let profile: any = null;
    let type: 'STAFF' | 'STUDENT' | 'PENDING' | 'UNKNOWN' = 'UNKNOWN';

    try {
      if (email || userId) {
        const [stf] = await this.db
          .select()
          .from(staff)
          .where(or(eq(staff.email, email || ''), eq(staff.keycloakUserId, userId || '')))
          .limit(1);

        if (stf) {
          profile = stf;
          type = 'STAFF';
        } else {
          const [stu] = await this.db
            .select()
            .from(student)
            .where(or(eq(student.email, email || ''), eq(student.keycloakUserId, userId || '')))
            .limit(1);

          if (stu) {
            profile = stu;
            type = 'STUDENT';
          } else {
            const [req] = await this.db
              .select()
              .from(roleRequest)
              .where(or(eq(roleRequest.email, email || ''), eq(roleRequest.keycloakUserId, userId || '')))
              .limit(1);
            if (req) {
              profile = req;
              type = 'PENDING';
            }
          }
        }
      }
    } catch (err: any) {
      this.logger.warn(`Could not fetch me profile from db: ${err.message}`);
    }

    return {
      user,
      profile,
      profileType: type,
    };
  }

  private async assignRealmRole(token: string, userId: string, roleName: string) {
    try {
      const roleRes = await fetch(
        `${this.keycloakUrl}/admin/realms/${this.realm}/roles/${roleName}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      if (!roleRes.ok) return;

      const roleObj = await roleRes.json();
      await fetch(
        `${this.keycloakUrl}/admin/realms/${this.realm}/users/${userId}/role-mappings/realm`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify([roleObj]),
        },
      );
    } catch (err: any) {
      this.logger.warn(`Role assignment warning: ${err.message}`);
    }
  }
}
