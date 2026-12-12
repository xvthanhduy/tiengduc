import "jsr:@supabase/functions-js/edge-runtime.d.ts";

// Legacy username/OTP authentication endpoint retired.
// The previous implementation is preserved in Git history.
const ALLOWED_ORIGINS = new Set(["https://xvthanhduy.github.io"]);
const RETIREMENT_MESSAGE =
  "This authentication endpoint has been retired. Please use email-magic-link.";

function cors(origin: string | null): Record<string, string> {
  const allowed = origin && ALLOWED_ORIGINS.has(origin)
    ? origin
    : "https://xvthanhduy.github.io";

  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

function retired(origin: string | null): Response {
  return new Response(JSON.stringify({
    error: RETIREMENT_MESSAGE,
    replacement: "email-magic-link",
  }), {
    status: 410,
    headers: {
      ...cors(origin),
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

Deno.serve((req: Request) => {
  const origin = req.headers.get("origin");

  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: cors(origin),
    });
  }

  // Do not process or log submitted credentials, usernames, or OTP codes.
  return retired(origin);
});
