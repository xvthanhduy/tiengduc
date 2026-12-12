import "jsr:@supabase/functions-js/edge-runtime.d.ts";

// Dedicated passwordless email-link sender.
// This function intentionally has no OTP verification endpoint.
const PROJECT_URL = Deno.env.get("SUPABASE_URL") || "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const AUTH_REDIRECT_URL = "https://xvthanhduy.github.io/tiengduc/";
const ALLOWED_ORIGINS = new Set(["https://xvthanhduy.github.io"]);
const PUBLIC_MESSAGE = "Nếu email hợp lệ, liên kết đăng nhập sẽ được gửi đến hộp thư của bạn.";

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

async function consumeLimit(email: string, ip: string): Promise<boolean> {
  const emailResponse = await rest("/rest/v1/rpc/consume_sierra_auth_rate_limit", {
    method: "POST",
    body: JSON.stringify({
      p_scope_hash: await sha256("email:" + email),
      p_action: "request",
      p_limit: 3,
      p_window_seconds: 900,
      p_cooldown_seconds: 60,
    }),
  });
  if (!emailResponse.ok || await emailResponse.json() !== true) return false;

  const ipResponse = await rest("/rest/v1/rpc/consume_sierra_auth_rate_limit", {
    method: "POST",
    body: JSON.stringify({
      p_scope_hash: await sha256("ip:" + ip),
      p_action: "request",
      p_limit: 15,
      p_window_seconds: 900,
      p_cooldown_seconds: 10,
    }),
  });
  if (!ipResponse.ok || await ipResponse.json() !== true) return false;
  return true;
}

async function sendMagicLink(email: string, createUser: boolean, ip: string): Promise<"accepted" | "rate_limited" | "unavailable"> {
  if (!await consumeLimit(email, ip)) return "rate_limited";
  const response = await rest("/auth/v1/otp?redirect_to=" + encodeURIComponent(AUTH_REDIRECT_URL), {
    method: "POST",
    body: JSON.stringify({ email, create_user: createUser }),
  });
  if (response.status >= 500) return "unavailable";
  if (response.status === 429) return "rate_limited";
  if (!response.ok) return "accepted"; // Keep account-existence responses generic.
  return "accepted";
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405, origin);
  if (origin && !ALLOWED_ORIGINS.has(origin)) return json({ error: "Origin not allowed." }, 403, origin);
  if (!PROJECT_URL || !SERVICE_KEY) return json({ error: "Authentication service unavailable." }, 503, origin);

  try {
    const raw = await req.text();
    if (raw.length > 2048) return json({ error: "Invalid request." }, 400, origin);
    const input = JSON.parse(raw);
    const email = normalizeEmail(input?.email);
    if (!validEmail(email) || typeof input?.create_user !== "boolean") {
      return json({ error: "Invalid request." }, 400, origin);
    }

    const result = await sendMagicLink(email, input.create_user, getClientIp(req));
    if (result === "unavailable") {
      return json({ error: "Email delivery is temporarily unavailable. Please try again later." }, 503, origin);
    }
    if (result === "rate_limited") {
      return json({ error: "Too many requests. Please try again later." }, 429, origin);
    }
    return json({ ok: true, message: PUBLIC_MESSAGE }, 200, origin);
  } catch {
    return json({ error: "Invalid request." }, 400, origin);
  }
});
