const ENGINE = "SIERRA Image Discovery Runtime V1.0.0";
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const ALLOWED_IMAGE_HOSTS = new Set(["upload.wikimedia.org", "thumb.wikimedia.org"]);
const ALLOWED_LICENSES = new Set(["CC0", "PUBLIC_DOMAIN", "CC_BY"]);
const GROQ_MODEL = "qwen/qwen3.8-27b";
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

function getConfig() {
  const url = (Deno.env.get("SUPABASE_URL") || "").replace(/\/+$/, "");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url) || !anonKey || !serviceKey) throw new Error("IMAGE_RUNTIME_CONFIGURATION_MISSING");
  return { url, anonKey, serviceKey };
}
function cors(req: Request) {
  const configured = (Deno.env.get("SIERRA_ALLOWED_ORIGINS") || "").split(/[;,\s]+/).map((x) => x.trim()).filter(Boolean);
  const allowed = new Set(configured.length ? configured : ["https://xvthanhduy.github.io", "http://localhost:5173", "http://127.0.0.1:5173"]);
  const origin = req.headers.get("origin") || "";
  return {
    "Access-Control-Allow-Origin": allowed.has(origin) ? origin : "null",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
    "Content-Type": "application/json; charset=utf-8",
  };
}
function reply(req: Request, body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: cors(req) });
}
function bearer(req: Request) {
  const match = (req.headers.get("authorization") || "").match(/^Bearer\s+([A-Za-z0-9._~-]+)$/i);
  return match && match[1].length <= 8192 ? match[1] : null;
}
async function authenticate(req: Request, config: ReturnType<typeof getConfig>) {
  const token = bearer(req);
  if (!token) return { ok: false as const, status: 401, message: "A signed-in member session is required." };
  const response = await fetch(config.url + "/auth/v1/user", {
    headers: { apikey: config.anonKey, Authorization: "Bearer " + token, Accept: "application/json" },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) return { ok: false as const, status: 401, message: "The member session is invalid or expired." };
  const user = await response.json();
  if (!user || typeof user.id !== "string") return { ok: false as const, status: 401, message: "The member identity could not be verified." };
  return { ok: true as const, userId: user.id, token };
}
function safeUuid(value: unknown): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
function serviceHeaders(config: ReturnType<typeof getConfig>) {
  return { apikey: config.serviceKey, Authorization: "Bearer " + config.serviceKey, Accept: "application/json" };
}
async function readOwnedVocabulary(config: ReturnType<typeof getConfig>, token: string, userId: string, vocabularyId: string) {
  const params = new URLSearchParams({
    select: "id,user_id,word,article,part_of_speech,meaning,image_asset_id",
    id: "eq." + vocabularyId,
    user_id: "eq." + userId,
    limit: "1",
  });
  const response = await fetch(config.url + "/rest/v1/user_vocabulary?" + params.toString(), {
    headers: { apikey: config.anonKey, Authorization: "Bearer " + token, Accept: "application/json" },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("OWNED_VOCABULARY_READ_FAILED");
  const rows = await response.json();
  return Array.isArray(rows) && rows.length === 1 ? rows[0] : null;
}
async function vocabularyKey(row: Record<string, unknown>) {
  const norm = (value: unknown) => String(value || "").normalize("NFC").toLocaleLowerCase("de").trim().replace(/\s+/g, " ");
  const source = [norm(row.article), norm(row.word), norm(row.part_of_speech), norm(row.meaning)].join("|");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(source));
  const hash = Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
  return "de-" + hash.slice(0, 32);
}
async function findApprovedAsset(config: ReturnType<typeof getConfig>, key: string) {
  const params = new URLSearchParams({
    select: "id,vocabulary_key,image_path,mime_type,alt_text,attribution_text,license_code,source_page_url,status,is_primary",
    vocabulary_key: "eq." + key, status: "eq.approved", is_primary: "eq.true", limit: "1",
  });
  const response = await fetch(config.url + "/rest/v1/vocabulary_image_assets?" + params.toString(), {
    headers: serviceHeaders(config), signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("APPROVED_ASSET_LOOKUP_FAILED");
  const rows = await response.json();
  return Array.isArray(rows) && rows.length ? rows[0] : null;
}
async function linkVocabulary(config: ReturnType<typeof getConfig>, userId: string, vocabularyId: string, assetId: string) {
  const params = new URLSearchParams({ id: "eq." + vocabularyId, user_id: "eq." + userId });
  const response = await fetch(config.url + "/rest/v1/user_vocabulary?" + params.toString(), {
    method: "PATCH",
    headers: { ...serviceHeaders(config), "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({ image_asset_id: assetId }),
    signal: AbortSignal.timeout(8000),
  });
  return response.ok;
}
function publicUrl(config: ReturnType<typeof getConfig>, path: string) {
  const parts = path.split("/");
  if (!parts.length || parts.some((part) => !part || part === "." || part === "..")) throw new Error("INVALID_STORAGE_PATH");
  return config.url + "/storage/v1/object/public/vocabulary-images/" + parts.map(encodeURIComponent).join("/");
}
async function discover(config: ReturnType<typeof getConfig>, token: string, row: Record<string, unknown>) {
  const word = String(row.word || "").trim();
  const german = [String(row.article || "").trim(), word].filter(Boolean).join(" ");
  const response = await fetch(config.url + "/functions/v1/discover-vocabulary-image", {
    method: "POST",
    headers: { apikey: config.anonKey, Authorization: "Bearer " + token, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ word: word, germanTerm: german, englishTerm: "", imageSearchTerm: word }),
    signal: AbortSignal.timeout(45000),
  });
  if (!response.ok) throw new Error("DISCOVERY_ENGINE_HTTP_" + response.status);
  return await response.json();
}
function eligible(candidate: any) {
  return Boolean(candidate && candidate.status === "AUTO_APPROVED" &&
    ALLOWED_LICENSES.has(candidate.licenseCategory) &&
    candidate.attributionComplete === true &&
    typeof candidate.attributionText === "string" && candidate.attributionText.trim() &&
    typeof candidate.licenseUrl === "string" && candidate.licenseUrl.startsWith("https://") &&
    typeof candidate.sourceUrl === "string" && typeof candidate.sourcePage === "string" &&
    Number(candidate.totalScore) >= 82 &&
    (!Array.isArray(candidate.rejectionReasons) || candidate.rejectionReasons.length === 0) &&
    (!Array.isArray(candidate.semanticConflicts) || candidate.semanticConflicts.length === 0));
}
function safeMediaUrl(raw: string) {
  const url = new URL(raw);
  if (url.protocol !== "https:" || !ALLOWED_IMAGE_HOSTS.has(url.hostname.toLowerCase()) || url.username || url.password || url.port || url.hash) {
    throw new Error("WIKIMEDIA_MEDIA_URL_REJECTED");
  }
  return url;
}
function detectMime(bytes: Uint8Array) {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) return "image/png";
  if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "image/webp";
  return "unknown";
}
async function downloadImage(rawUrl: string) {
  let current = safeMediaUrl(rawUrl);
  let response: Response | null = null;
  for (let hop = 0; hop <= 3; hop++) {
    response = await fetch(current.toString(), {
      method: "GET", redirect: "manual", headers: { "User-Agent": "SIERRA-GermanLearning/ImageRuntime/1.0" },
      signal: AbortSignal.timeout(12000),
    });
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get("location");
      if (!location || hop === 3) throw new Error("WIKIMEDIA_REDIRECT_LIMIT");
      current = safeMediaUrl(new URL(location, current).toString());
      continue;
    }
    break;
  }
  if (!response || !response.ok || !response.body) throw new Error("WIKIMEDIA_IMAGE_DOWNLOAD_FAILED");
  const declaredLength = response.headers.get("content-length");
  if (declaredLength !== null) {
    const length = Number(declaredLength);
    if (!Number.isFinite(length) || length < 1 || length > MAX_IMAGE_BYTES) {
      await response.body.cancel();
      throw new Error("IMAGE_SIZE_LIMIT_EXCEEDED");
    }
  }
  const declaredMime = (response.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (!["image/jpeg", "image/png", "image/webp"].includes(declaredMime)) {
    await response.body.cancel();
    throw new Error("IMAGE_MIME_NOT_ALLOWED");
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.length;
      if (size > MAX_IMAGE_BYTES) {
        await reader.cancel();
        throw new Error("IMAGE_SIZE_LIMIT_EXCEEDED");
      }
      chunks.push(part.value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  const actualMime = detectMime(bytes);
  if (!size || actualMime === "unknown" || actualMime !== declaredMime ||
      (declaredLength !== null && Number(declaredLength) !== size)) throw new Error("IMAGE_BINARY_VALIDATION_FAILED");
  return { bytes, mimeType: actualMime, size };
}
function base64(bytes: Uint8Array) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, Math.min(bytes.length, i + 0x8000)));
  return btoa(binary);
}
async function verifyVision(bytes: Uint8Array, mime: string, row: Record<string, unknown>) {
  const key = Deno.env.get("GROQ_API_KEY") || "";
  if (!key || Deno.env.get("SIERRA_GROQ_VISION_ENABLED") !== "true") return { configured: false, passed: false, status: "VISION_PROVIDER_UNAVAILABLE" };
  const german = [String(row.article || "").trim(), String(row.word || "").trim()].filter(Boolean).join(" ");
  const prompt = [
    "You are SIERRA's strict German vocabulary-image verifier.",
    "Inspect the actual image pixels. Do not infer content from the filename, URL, or metadata.",
    "German vocabulary: " + german,
    "Vietnamese meaning: " + String(row.meaning || ""),
    "Decide whether the main visible subject clearly depicts the vocabulary meaning.",
    "If ambiguous, loosely related, a different sense, or not visibly identifiable, set matches_target=false.",
    "Distinguish commonly confused animals, plants, objects, and senses. Do not approve a broad related category.",
    'Return only JSON: {"matches_target":boolean,"confidence":number,"observed_subject":string,"explanation":string}.',
    "Automatic approval requires matches_target=true and confidence >= 0.90.",
  ].join("\n");
  let response: Response;
  try {
    response = await fetch(GROQ_URL, {
      method: "POST",
      headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages: [{ role: "user", content: [
          { type: "text", text: prompt },
          { type: "image_url", image_url: { url: "data:" + mime + ";base64," + base64(bytes) } },
        ] }],
        temperature: 0.1, max_completion_tokens: 300, stream: false, response_format: { type: "json_object" },
      }),
      signal: AbortSignal.timeout(25000),
    });
  } catch (_error) {
    return { configured: true, passed: false, status: "VISION_REQUEST_FAILED" };
  }
  if (!response.ok) return { configured: true, passed: false, status: response.status === 429 ? "VISION_RATE_LIMITED" : "VISION_PROVIDER_ERROR" };
  try {
    const payload = await response.json();
    const content = payload?.choices?.[0]?.message?.content;
    if (typeof content !== "string") return { configured: true, passed: false, status: "VISION_INVALID_RESPONSE" };
    const value = JSON.parse(content);
    const confidence = Number(value.confidence);
    if (typeof value.matches_target !== "boolean" || !Number.isFinite(confidence) || confidence < 0 || confidence > 1 ||
        typeof value.observed_subject !== "string" || typeof value.explanation !== "string") {
      return { configured: true, passed: false, status: "VISION_INVALID_RESPONSE" };
    }
    const passed = value.matches_target === true && confidence >= 0.90;
    return { configured: true, passed, status: passed ? "VISION_MATCH_CONFIRMED" : "VISION_DID_NOT_PASS",
      matchesTarget: value.matches_target, confidence,
      observedSubject: value.observed_subject.slice(0, 300), explanation: value.explanation.slice(0, 500) };
  } catch (_error) {
    return { configured: true, passed: false, status: "VISION_INVALID_RESPONSE" };
  }
}
function extension(mime: string) {
  if (mime === "image/jpeg") return "jpg";
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  throw new Error("UNSUPPORTED_IMAGE_MIME");
}
async function deleteUploaded(config: ReturnType<typeof getConfig>, path: string) {
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  await fetch(config.url + "/storage/v1/object/vocabulary-images/" + encoded, {
    method: "DELETE", headers: serviceHeaders(config), signal: AbortSignal.timeout(8000),
  }).catch(() => undefined);
}
async function storeAsset(config: ReturnType<typeof getConfig>, userId: string, vocabularyId: string,
  row: Record<string, unknown>, candidate: any, media: any, vision: any, key: string) {
  const pageId = Number(candidate.pageId);
  if (!Number.isSafeInteger(pageId) || pageId <= 0) throw new Error("INVALID_WIKIMEDIA_PAGE_ID");
  const path = key + "/" + pageId + "-" + crypto.randomUUID() + "." + extension(media.mimeType);
  const encodedPath = path.split("/").map(encodeURIComponent).join("/");
  const upload = await fetch(config.url + "/storage/v1/object/vocabulary-images/" + encodedPath, {
    method: "POST",
    headers: { ...serviceHeaders(config), "Content-Type": media.mimeType,
      "Cache-Control": "public, max-age=31536000, immutable", "x-upsert": "false" },
    body: media.bytes, signal: AbortSignal.timeout(20000),
  });
  if (!upload.ok) throw new Error("STORAGE_UPLOAD_FAILED_" + upload.status);

  const german = [String(row.article || "").trim(), String(row.word || "").trim()].filter(Boolean).join(" ");
  const assetRow = {
    vocabulary_key: key, word: german, meaning: String(row.meaning || ""),
    part_of_speech: String(row.part_of_speech || ""), image_path: path, mime_type: media.mimeType,
    file_size_bytes: media.size, source_url: String(candidate.sourceUrl),
    source_name: String(candidate.artist || candidate.credit || ""),
    license_code: String(candidate.licenseCategory), license_url: String(candidate.licenseUrl),
    attribution_text: String(candidate.attributionText),
    alt_text: String(candidate.description || candidate.title || german),
    confidence: vision.confidence, status: "approved", is_primary: true,
    source_provider: "wikimedia_commons", source_page_id: pageId, source_page_url: String(candidate.sourcePage),
    vision_provider: "groq", vision_model: GROQ_MODEL,
    vision_observed_subject: String(vision.observedSubject || ""),
    vision_explanation: String(vision.explanation || ""), moderated_at: new Date().toISOString(),
  };
  const inserted = await fetch(config.url + "/rest/v1/vocabulary_image_assets", {
    method: "POST",
    headers: { ...serviceHeaders(config), "Content-Type": "application/json", Prefer: "return=representation" },
    body: JSON.stringify(assetRow), signal: AbortSignal.timeout(12000),
  });
  if (!inserted.ok) {
    await deleteUploaded(config, path);
    if (inserted.status === 409 || inserted.status === 400) {
      const duplicate = await findApprovedAsset(config, key);
      if (duplicate) {
        const linkedDuplicate = await linkVocabulary(config, userId, vocabularyId, String(duplicate.id));
        return { asset: duplicate, linked: linkedDuplicate, reused: true };
      }
    }
    throw new Error("IMAGE_ASSET_INSERT_FAILED_" + inserted.status);
  }
  const returned = await inserted.json();
  const asset = Array.isArray(returned) ? returned[0] : returned;
  if (!asset || typeof asset.id !== "string") {
    await deleteUploaded(config, path);
    throw new Error("IMAGE_ASSET_INSERT_RETURNED_NO_ID");
  }
  const linked = await linkVocabulary(config, userId, vocabularyId, asset.id);
  return { asset, linked, reused: false };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  if (req.method !== "POST") return reply(req, { success: false, status: "METHOD_NOT_ALLOWED" }, 405);
  let config: ReturnType<typeof getConfig>;
  try { config = getConfig(); }
  catch (_error) { return reply(req, { success: false, status: "SERVER_CONFIGURATION_MISSING" }, 503); }

  try {
    const auth = await authenticate(req, config);
    if (!auth.ok) return reply(req, { success: false, status: "UNAUTHENTICATED", error: auth.message }, auth.status);
    const body = await req.json().catch(() => ({}));
    if (!safeUuid(body && body.vocabularyId)) return reply(req, { success: false, status: "INVALID_VOCABULARY_ID" }, 400);
    const vocabularyId = String(body.vocabularyId);
    const row = await readOwnedVocabulary(config, auth.token, auth.userId, vocabularyId);
    if (!row) return reply(req, { success: false, status: "VOCABULARY_NOT_FOUND" }, 404);

    if (typeof row.image_asset_id === "string") {
      const params = new URLSearchParams({
        select: "id,vocabulary_key,image_path,mime_type,alt_text,attribution_text,license_code,source_page_url,status,is_primary",
        id: "eq." + row.image_asset_id, status: "eq.approved", is_primary: "eq.true", limit: "1",
      });
      const byId = await fetch(config.url + "/rest/v1/vocabulary_image_assets?" + params.toString(), {
        headers: serviceHeaders(config), signal: AbortSignal.timeout(8000),
      });
      if (byId.ok) {
        const values = await byId.json();
        if (Array.isArray(values) && values[0]) return reply(req, {
          success: true, status: "APPROVED_ASSET_FOUND",
          asset: { ...values[0], image_url: publicUrl(config, values[0].image_path) }, linked: true, reused: true,
        });
      }
    }

    const key = await vocabularyKey(row);
    const existing = await findApprovedAsset(config, key);
    if (existing) {
      const linked = await linkVocabulary(config, auth.userId, vocabularyId, String(existing.id));
      return reply(req, { success: true, status: "APPROVED_ASSET_FOUND",
        asset: { ...existing, image_url: publicUrl(config, existing.image_path) }, linked, reused: true });
    }

    const discovery = await discover(config, auth.token, row);
    if (!discovery || discovery.success !== true || !Array.isArray(discovery.candidates)) {
      return reply(req, { success: false, status: "DISCOVERY_FAILED" }, 502);
    }
    const candidates = discovery.candidates.filter(eligible).sort((a: any, b: any) => Number(b.totalScore) - Number(a.totalScore));
    if (!candidates.length) return reply(req, { success: true, status: "NO_LICENSE_ELIGIBLE_CANDIDATE", asset: null, writes: false });

    const keyConfigured = Boolean(Deno.env.get("GROQ_API_KEY"));
    const visionEnabled = Deno.env.get("SIERRA_GROQ_VISION_ENABLED") === "true";
    if (!keyConfigured || !visionEnabled) {
      return reply(req, { success: true, status: "VISION_PROVIDER_UNAVAILABLE", asset: null, writes: false,
        message: "Vision must be explicitly configured before an image can be approved." });
    }

    const candidate = candidates[0];
    const media = await downloadImage(String(candidate.imageUrl));
    const vision = await verifyVision(media.bytes, media.mimeType, row);
    if (!vision.passed) return reply(req, {
      success: true, status: vision.status || "VISION_DID_NOT_PASS", asset: null, writes: false,
      vision: { confidence: vision.confidence || null, matchesTarget: vision.matchesTarget || false },
    });

    const stored = await storeAsset(config, auth.userId, vocabularyId, row, candidate, media, vision, key);
    return reply(req, {
      success: true, status: "IMAGE_APPROVED_AND_STORED",
      asset: { ...stored.asset, image_url: publicUrl(config, stored.asset.image_path) },
      linked: stored.linked, reused: stored.reused,
      moderation: { license: candidate.licenseCategory, attributionComplete: true,
        visionProvider: "groq", visionModel: GROQ_MODEL, confidence: vision.confidence, matchesTarget: vision.matchesTarget },
      safety: { uploaded: !stored.reused, databaseWritten: !stored.reused, approvalRequiresVisionMatch: true },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "UNEXPECTED_RUNTIME_ERROR";
    const status = message === "OWNED_VOCABULARY_READ_FAILED" ? 502 : 500;
    return reply(req, { success: false, status: "IMAGE_RUNTIME_ERROR", error: message }, status);
  }
});
