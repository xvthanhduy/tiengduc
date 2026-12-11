import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const PROJECT_URL = Deno.env.get("SUPABASE_URL") || "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const TABLE = "profiles";
const AUTH_REDIRECT_URL = "https://xvthanhduy.github.io/tiengduc/";
const ALLOWED_ORIGINS = new Set(["https://xvthanhduy.github.io"]);
const PUBLIC_MESSAGE = "Nếu email hợp lệ, liên kết đăng nhập sẽ được gửi đến hộp thư của bạn.";
const VERIFY_MESSAGE = "Mã không hợp lệ hoặc đã hết hạn.";
type OtpRequestResult = "accepted" | "rate_limited" | "unavailable";

function cors(origin: string | null): Record<string, string> {
  const allowed = origin && ALLOWED_ORIGINS.has(origin) ? origin : "https://xvthanhduy.github.io";
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

function json(body: unknown, status: number, origin: string | null): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors(origin), "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function normalizeEmail(value: unknown): string {
  return String(value || "").normalize("NFKC").trim().toLowerCase();
}

function validEmail(value: string): boolean {
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function normalizeUsername(value: unknown): string {
  return String(value || "").normalize("NFKC").trim().toLowerCase();
}

function validUsername(value: string): boolean {
  return /^[a-z0-9][a-z0-9._+-]{0,63}$/.test(value);
}

async function sha256(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest)).map((part) => part.toString(16).padStart(2, "0")).join("");
}

function getClientIp(req: Request): string {
  const cf = req.headers.get("cf-connecting-ip") || "";
  const real = req.headers.get("x-real-ip") || "";
  const forwarded = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim();
  return (cf || real || forwarded || "unavailable").slice(0, 96);
}

async function rest(path: string, init: RequestInit = {}): Promise<Response> {
  return await fetch(PROJECT_URL + path, {
    ...init,
    headers: {
      "apikey": SERVICE_KEY,
      "Authorization": "Bearer " + SERVICE_KEY,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
  });
}

async function consumeLimit(scope: string, action: "request" | "verify", limit: number, windowSeconds: number, cooldownSeconds: number): Promise<boolean> {
  const response = await rest("/rest/v1/rpc/consume_sierra_auth_rate_limit", {
    method: "POST",
    body: JSON.stringify({
      p_scope_hash: await sha256(scope),
      p_action: action,
      p_limit: limit,
      p_window_seconds: windowSeconds,
      p_cooldown_seconds: cooldownSeconds,
    }),
  });
  if (!response.ok) return false;
  return await response.json() === true;
}

async function checkLimits(username: string, ip: string, action: "request" | "verify"): Promise<boolean> {
  const isRequest = action === "request";
  const perUser = await consumeLimit("username:" + username, action, isRequest ? 3 : 5, 900, isRequest ? 60 : 0);
  const perIp = await consumeLimit("ip:" + ip, action, isRequest ? 15 : 30, 900, isRequest ? 10 : 0);
  return perUser && perIp;
}

async function resolveConfirmedEmail(username: string): Promise<string | null> {
  const profileResponse = await rest(
    "/rest/v1/" + TABLE + "?select=id&username=eq." + encodeURIComponent(username) + "&limit=1",
  );
  if (!profileResponse.ok) return null;
  const profiles = await profileResponse.json();
  if (!Array.isArray(profiles) || profiles.length !== 1 || !profiles[0]?.id) return null;
  const userResponse = await rest("/auth/v1/admin/users/" + encodeURIComponent(String(profiles[0].id)));
  if (!userResponse.ok) return null;
  const user = await userResponse.json();
  const email = typeof user?.email === "string" ? user.email : "";
  if (!email || !(user.email_confirmed_at || user.confirmed_at)) return null;
  return email;
}

async function requestOtp(username: string, ip: string): Promise<OtpRequestResult> {
  if (!await checkLimits(username, ip, "request")) return "rate_limited";
  const email = await resolveConfirmedEmail(username);
  if (!email) return "accepted";
  // The address is resolved and consumed server-side; it is never returned to the browser.
  const response = await rest("/auth/v1/otp?redirect_to=" + encodeURIComponent(AUTH_REDIRECT_URL), {
    method: "POST",
    body: JSON.stringify({ email, create_user: false }),
  });
  if (response.status >= 500) return "unavailable";
  if (response.status === 429) return "rate_limited";
  return "accepted";
}

async function verifyOtp(username: string, token: string, ip: string): Promise<{ access_token: string; refresh_token: string; expires_at?: number } | null> {
  if (!await checkLimits(username, ip, "verify")) return null;
  const email = await resolveConfirmedEmail(username);
  if (!email) return null;
  const response = await rest("/auth/v1/verify", {
    method: "POST",
    body: JSON.stringify({ email, token, type: "email" }),
  });
  if (!response.ok) return null;
  const session = await response.json();
  if (typeof session?.access_token !== "string" || typeof session?.refresh_token !== "string") return null;
  return {
    access_token: session.access_token,
    refresh_token: session.refresh_token,
    ...(typeof session.expires_at === "number" ? { expires_at: session.expires_at } : {}),
  };
}

async function checkEmailLimits(email: string, ip: string, action: "request" | "verify"): Promise<boolean> {
  const isRequest = action === "request";
  const perEmail = await consumeLimit("email:" + email, action, isRequest ? 3 : 5, 900, isRequest ? 60 : 0);
  const perIp = await consumeLimit("ip:" + ip, action, isRequest ? 15 : 30, 900, isRequest ? 10 : 0);
  return perEmail && perIp;
}

async function requestOtpByEmail(email: string, createUser: boolean, ip: string): Promise<OtpRequestResult> {
  if (!await checkEmailLimits(email, ip, "request")) return "rate_limited";
  const response = await rest("/auth/v1/otp?redirect_to=" + encodeURIComponent(AUTH_REDIRECT_URL), {
    method: "POST",
    body: JSON.stringify({ email, create_user: createUser }),
  });
  if (response.status >= 500) return "unavailable";
  if (response.status === 429) return "rate_limited";
  return "accepted";
}

async function verifyOtpByEmail(email: string, token: string, ip: string): Promise<{ access_token: string; refresh_token: string; expires_at?: number } | null> {
  if (!await checkEmailLimits(email, ip, "verify")) return null;
  const response = await rest("/auth/v1/verify", {
    method: "POST",
    body: JSON.stringify({ email, token, type: "email" }),
  });
  if (!response.ok) return null;
  const session = await response.json();
  if (typeof session?.access_token !== "string" || typeof session?.refresh_token !== "string") return null;
  return {
    access_token: session.access_token,
    refresh_token: session.refresh_token,
    ...(typeof session.expires_at === "number" ? { expires_at: session.expires_at } : {}),
  };
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405, origin);
  if (origin && !ALLOWED_ORIGINS.has(origin)) return json({ error: "Origin not allowed." }, 403, origin);
  if (!PROJECT_URL || !SERVICE_KEY) return json({ error: "Authentication service unavailable." }, 503, origin);

  const ip = getClientIp(req);
  try {
    const raw = await req.text();
    if (raw.length > 2048) return json({ error: "Invalid request." }, 400, origin);
    const input = JSON.parse(raw);
    const action = input?.action;
    const email = normalizeEmail(input?.email);
    const username = normalizeUsername(input?.username);

    if (action === "request_otp") {
      let requestResult: OtpRequestResult = "accepted";
      if (validEmail(email)) {
        try { requestResult = await requestOtpByEmail(email, input?.create_user === true, ip); } catch { requestResult = "unavailable"; }
      } else if (validUsername(username)) {
        try { requestResult = await requestOtp(username, ip); } catch { requestResult = "unavailable"; }
      } else {
        try { await consumeLimit("ip:" + ip, "request", 15, 900, 10); } catch { /* Keep account response generic. */ }
      }
      if (requestResult === "unavailable") {
        return json({ error: "Email delivery is temporarily unavailable. Please try again later." }, 503, origin);
      }
      if (requestResult === "rate_limited") {
        return json({ error: "Too many requests. Please try again later." }, 429, origin);
      }
      return json({ ok: true, message: PUBLIC_MESSAGE }, 200, origin);
    }

    if (action === "verify_otp") {
      const token = String(input?.token || "").trim();
      if (!/^\d{6}$/.test(token)) {
        await consumeLimit("ip:" + ip, "verify", 30, 900, 0);
        return json({ error: VERIFY_MESSAGE }, 400, origin);
      }
      let session = null;
      if (validEmail(email)) {
        try { session = await verifyOtpByEmail(email, token, ip); } catch { /* Never log email or code. */ }
      } else if (validUsername(username)) {
        try { session = await verifyOtp(username, token, ip); } catch { /* Never log email or code. */ }
      } else {
        await consumeLimit("ip:" + ip, "verify", 30, 900, 0);
      }
      if (session) return json(session, 200, origin);
      return json({ error: VERIFY_MESSAGE }, 400, origin);
    }

    return json({ error: "Invalid request." }, 400, origin);
  } catch {
    return json({ error: "Invalid request." }, 400, origin);
  }
});
