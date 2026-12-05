export class ApiError extends Error {
  public readonly status: number;
  public readonly requestId: string;
  public readonly details?: unknown;

  constructor(
    status: number,
    message: string,
    requestId: string,
    details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.requestId = requestId;
    this.details = details;
  }
}

export interface ApiRequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined | null>;
  skipDebugLog?: boolean;
  /** Optional explicit token override (useful in Server Actions) */
  token?: string | null;
  /** Internal flag to prevent infinite refresh retry loops */
  _retriedAfterRefresh?: boolean;
}

const isServer = typeof window === "undefined";
const isDev = process.env.NODE_ENV !== "production";

let activeRefreshPromise: Promise<string | null> | null = null;

async function refreshBrowserAccessToken(): Promise<string | null> {
  if (isServer || typeof window === "undefined") return null;

  const refreshToken = localStorage.getItem("sms_refresh_token");
  if (!refreshToken) return null;

  if (!activeRefreshPromise) {
    activeRefreshPromise = (async () => {
      try {
        const res = await fetch(`${window.location.origin}/api/v1/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refreshToken }),
          credentials: "include",
        });

        if (!res.ok) return null;
        const body = await res.json();
        const data = body?.data && typeof body.data === "object" ? body.data : body;
        if (data?.accessToken) {
          localStorage.setItem("sms_access_token", data.accessToken);
          if (data.refreshToken) {
            localStorage.setItem("sms_refresh_token", data.refreshToken);
          }
          if (data.user) {
            localStorage.setItem("sms_active_user", JSON.stringify(data.user));
          }
          document.cookie = `sms_access_token=${data.accessToken}; path=/; SameSite=Lax`;
          return data.accessToken as string;
        }
        return null;
      } catch {
        return null;
      } finally {
        activeRefreshPromise = null;
      }
    })();
  }

  return activeRefreshPromise;
}

async function resolveAuthToken(explicitToken?: string | null): Promise<string | null> {
  if (explicitToken !== undefined) return explicitToken;

  if (!isServer) {
    return typeof window !== "undefined" ? localStorage.getItem("sms_access_token") : null;
  }

  // Automatically read HttpOnly session cookie during SSR / Server Actions
  try {
    const { cookies } = await import("next/headers");
    const cookieStore = await cookies();
    return cookieStore.get("sms_access_token")?.value ?? null;
  } catch {
    return null;
  }
}

function generateRequestId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function apiClient<T>(
  endpoint: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const {
    params,
    skipDebugLog,
    token: explicitToken,
    headers: customHeaders,
    _retriedAfterRefresh,
    ...fetchOptions
  } = options;

  // 1. Build target URL:
  //    - Server-side calls hit NestJS directly (process.env.API_URL)
  //    - Browser calls hit Next.js BFF proxy (/api/v1/*)
  const serverBase = process.env["API_URL"] || "http://127.0.0.1:4000";
  const normalizedPath = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  const url = isServer
    ? new URL(`${serverBase}/api/v1${normalizedPath}`)
    : new URL(`/api/v1${normalizedPath}`, window.location.origin);

  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    });
  }

  // 2. Attach correlation ID & auth headers
  const requestId = generateRequestId();
  const token = await resolveAuthToken(explicitToken);
  const method = (fetchOptions.method || "GET").toUpperCase();
  const startTime = performance.now();

  const headers: Record<string, string> = {
    ...(fetchOptions.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
    "X-Request-ID": requestId,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(customHeaders as Record<string, string>),
  };

  try {
    const response = await fetch(url.toString(), {
      ...fetchOptions,
      headers,
      credentials: "include",
    });

    const durationMs = Math.round(performance.now() - startTime);
    const serverRequestId = response.headers.get("X-Request-Id") || requestId;

    // Handle 204 No Content cleanly
    const rawText = await response.text();
    let rawBody: any = null;
    if (rawText) {
      try {
        rawBody = JSON.parse(rawText);
      } catch {
        rawBody = rawText;
      }
    }

    // 3. Centralized Development Debug Logger
    if (isDev && !skipDebugLog && !isServer) {
      const badge = response.ok ? "✅" : "❌";
      console.groupCollapsed(
        `${badge} [API] ${method} ${normalizedPath} → ${response.status} (${durationMs}ms) [${serverRequestId}]`,
      );
      if (params) console.log("Query Params:", params);
      if (fetchOptions.body && typeof fetchOptions.body === "string") {
        try {
          console.log("Request Body:", JSON.parse(fetchOptions.body));
        } catch {
          console.log("Request Body:", fetchOptions.body);
        }
      }
      console.log("Response Payload:", rawBody);
      console.groupEnd();
    }

    // 4. Unified Error Handling
    if (!response.ok) {
      const errorMessage =
        (typeof rawBody === "object" && (rawBody?.detail || rawBody?.message || rawBody?.error)) ||
        `HTTP ${response.status}: ${response.statusText}`;

      if (response.status === 401 && !isServer && !normalizedPath.startsWith("/auth/")) {
        if (!_retriedAfterRefresh) {
          const freshToken = await refreshBrowserAccessToken();
          if (freshToken) {
            return apiClient<T>(endpoint, {
              ...options,
              token: freshToken,
              _retriedAfterRefresh: true,
            });
          }
        }
        localStorage.removeItem("sms_active_user");
        localStorage.removeItem("sms_access_token");
        localStorage.removeItem("sms_refresh_token");
        document.cookie = "sms_access_token=; path=/; Max-Age=0; SameSite=Lax";
        window.location.href = "/login";
      }

      throw new ApiError(response.status, String(errorMessage), serverRequestId, rawBody);
    }

    // 5. Unwrap NestJS ResponseInterceptor { data: ... } envelope
    if (rawBody && typeof rawBody === "object" && "data" in rawBody && Object.keys(rawBody).length <= 3) {
      return rawBody.data as T;
    }

    return rawBody as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;

    const durationMs = Math.round(performance.now() - startTime);
    if (isDev && !skipDebugLog && !isServer) {
      console.error(
        `🔥 [API NETWORK ERROR] ${method} ${normalizedPath} (${durationMs}ms) [${requestId}]`,
        error,
      );
    }

    throw new ApiError(
      0,
      "Backend API unreachable. Ensure apps/api is running on port 4000.",
      requestId,
      error,
    );
  }
}
