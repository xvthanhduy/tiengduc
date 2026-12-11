import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const PROJECT_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const BUCKET = "vocabulary-images";
const TABLE = "sierra_visual_assets";
const MAX_TERM = 80;
const MAX_SVG_BYTES = 48_000;
const REQUESTS_PER_MINUTE = 60;
const requestCounts = new Map<string, { start: number; count: number }>();
const ALLOWED_ORIGINS = new Set([
  "https://xvthanhduy.github.io",
]);

const cors = (origin: string | null) => ({
  "Access-Control-Allow-Origin": origin && ALLOWED_ORIGINS.has(origin) ? origin : "https://xvthanhduy.github.io",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});

function json(body: unknown, status = 200, origin: string | null = null) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors(origin), "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function normalizeWord(value: string): string {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/ß/g, "ss").toLocaleLowerCase("de-DE").trim()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 96);
}

function escapeXml(value: string): string {
  const entities: Record<string, string> = {
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;",
  };
  return value.replace(/[&<>"']/g, (ch) => entities[ch]);
}

function safeText(value: unknown, max = MAX_TERM): string {
  if (typeof value !== "string") return "";
  const text = value.normalize("NFC").trim();
  if (!text || text.length > max || !/^[\p{L}\p{M}\p{N} '\-]+$/u.test(text)) return "";
  return text;
}

function safeMeaning(value: unknown): string {
  if (typeof value !== "string") return "";
  const text = value.normalize("NFC").trim();
  if (!text || text.length > 160 || !/^[\p{L}\p{M}\p{N}\s.,;:!?()/'’\-]+$/u.test(text)) return "";
  return text;
}

function withinRateLimit(req: Request): boolean {
  const forwarded = req.headers.get("cf-connecting-ip") || req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for") || "unknown";
  const key = forwarded.split(",")[0].trim().slice(0, 80) || "unknown";
  const now = Date.now();
  const current = requestCounts.get(key);
  if (!current || now - current.start >= 60_000) {
    requestCounts.set(key, { start: now, count: 1 });
    return true;
  }
  if (current.count >= REQUESTS_PER_MINUTE) return false;
  current.count++;
  if (requestCounts.size > 10_000) {
    for (const [ip, entry] of requestCounts) if (now - entry.start >= 60_000) requestCounts.delete(ip);
  }
  return true;
}

function hash(text: string): number {
  let h = 2166136261;
  for (const char of text) h = Math.imul(h ^ char.codePointAt(0)!, 16777619);
  return h >>> 0;
}

type Scene = { label: string; icon: string; category: string };

function sceneFor(word: string, meaning: string, pos: string): Scene {
  const key = normalizeWord(`${word} ${meaning}`);
  const exact: Record<string, Scene> = {
    haus: { label: "Haus", icon: "house", category: "place" },
    detailliert: { label: "Etwas genau untersuchen", icon: "magnifier", category: "concept" },
    detailiert: { label: "Etwas genau untersuchen", icon: "magnifier", category: "concept" },
    verderblich: { label: "Lebensmittel verderben schnell", icon: "perishable", category: "food" },
    auto: { label: "Auto", icon: "car", category: "object" },
    leasen: { label: "Auto mieten", icon: "lease", category: "finance" },
    mieten: { label: "Mieten", icon: "lease", category: "finance" },
    firmeninhaber: { label: "Unternehmer", icon: "person", category: "person" },
    unternehmer: { label: "Unternehmer", icon: "person", category: "person" },
    unerheblich: { label: "Wichtig oder unwichtig?", icon: "compare", category: "concept" },
    zugegebenermassen: { label: "Etwas zugeben", icon: "conversation", category: "action" },
    schmetterling: { label: "Schmetterling", icon: "butterfly", category: "animal" },
    hund: { label: "Hund", icon: "dog", category: "animal" },
    katze: { label: "Katze", icon: "cat", category: "animal" },
    buch: { label: "Buch", icon: "book", category: "object" },
    fahrrad: { label: "Fahrrad", icon: "bike", category: "object" },
    herzinfarkt: { label: "Herzgesundheit", icon: "heart", category: "health" },
    schadigen: { label: "Beschädigen", icon: "plant", category: "action" },
    wertschatzung: { label: "Wertschätzung", icon: "award", category: "emotion" },
    staatskasse: { label: "Staatskasse", icon: "coins", category: "finance" },
    wohnraummangel: { label: "Wohnraum", icon: "buildings", category: "place" },
    website: { label: "Website", icon: "browser", category: "technology" },
  };
  const hit = exact[key] || exact[normalizeWord(word)];
  if (hit) return hit;
  const kind = pos.toLocaleLowerCase("de-DE");
  if (/verb|aktion|tätigkeit/.test(kind)) return { label: "Handlung", icon: "action", category: "action" };
  if (/person|beruf|occupation/.test(kind)) return { label: "Person", icon: "person", category: "person" };
  if (/ort|place|stadt|land/.test(kind)) return { label: "Ort", icon: "place", category: "place" };
  if (/gefühl|emotion/.test(kind)) return { label: "Gefühl", icon: "emotion", category: "emotion" };
  if (/finanz|geld|wirtschaft/.test(kind)) return { label: "Finanzen", icon: "coins", category: "finance" };
  if (/gesund|medizin/.test(kind)) return { label: "Gesundheit", icon: "health", category: "health" };
  if (/adj|adverb|abstrakt|abstract/.test(kind)) return { label: "Begriff", icon: "compare", category: "concept" };
  return { label: meaning || word, icon: "object", category: "object" };
}

function iconMarkup(name: string, color: string): string {
  const common = `fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"`;
  switch (name) {
    case "house": return `<path d="M190 360 500 120l310 240v370H190z" fill="#fff" stroke="${color}" stroke-width="14"/><path d="M440 730V500h120v230M300 430h90v90h-90zM610 430h90v90h-90z" ${common}/>`;
    case "car": case "lease": return `<path d="m190 520 60-170q18-48 75-48h350q50 0 74 50l66 168v175H190z" fill="#fff" stroke="${color}" stroke-width="14"/><path d="m300 355-45 150h470l-54-150z" fill="#cde9f5" stroke="${color}" stroke-width="10"/><circle cx="330" cy="700" r="58" fill="#31415b"/><circle cx="700" cy="700" r="58" fill="#31415b"/>${name === "lease" ? `<rect x="380" y="180" width="240" height="145" rx="15" fill="#fff4c2" stroke="${color}" stroke-width="12"/><path d="M430 225h140m-140 38h95" ${common}/>` : ""}`;
    case "magnifier": return `<rect x="200" y="250" width="440" height="450" rx="28" fill="#fff" stroke="${color}" stroke-width="14"/><path d="M300 360h240m-240 90h170m-170 90h210" ${common}/><circle cx="670" cy="590" r="150" fill="#d9efff" fill-opacity=".8" stroke="${color}" stroke-width="22"/><path d="m780 700 125 125" stroke="${color}" stroke-width="54" stroke-linecap="round"/><circle cx="670" cy="590" r="58" fill="#f3c65e"/><path d="M640 590h60m-30-30v60" stroke="#fff" stroke-width="14" stroke-linecap="round"/>`;
    case "perishable": return `<path d="M210 660q0-250 290-250t290 250v90H210z" fill="#f1d7a6" stroke="${color}" stroke-width="14"/><path d="M250 650h500" stroke="${color}" stroke-width="14"/><circle cx="390" cy="555" r="78" fill="#f27062"/><path d="M375 476q35-55 82-24-20 52-82 24z" fill="#67a975"/><circle cx="590" cy="565" r="72" fill="#f6c94e"/><path d="M585 493q15-48 58-38-4 43-58 38z" fill="#67a975"/><circle cx="730" cy="300" r="116" fill="#fff" stroke="${color}" stroke-width="14"/><path d="M730 220v86l55 34" ${common}/><path d="m650 372 160-160" stroke="#e78a68" stroke-width="15" stroke-linecap="round"/>`;
    case "person": return `<circle cx="500" cy="270" r="110" fill="#f2c9a5"/><path d="M310 760q8-330 190-330t190 330z" fill="#315b83"/><path d="m420 445 80 105 80-105" fill="#fff"/>`;
    case "compare": return `<circle cx="280" cy="610" r="80" fill="#f5c86a"/><path d="M530 680 720 290l190 390z" fill="#86c6a4"/><path d="M160 790h720M450 445h100m-75-50 75 50-75 50" ${common}/>`;
    case "conversation": return `<path d="M140 200h420q50 0 50 50v230q0 50-50 50H330l-120 100v-100h-70q-50 0-50-50V250q0-50 50-50z" fill="#fff" stroke="${color}" stroke-width="12"/><path d="M500 420h300q50 0 50 50v180q0 50-50 50h-70v90L610 700H500q-50 0-50-50" fill="#e4f5e8" stroke="${color}" stroke-width="12"/><circle cx="250" cy="370" r="16" fill="${color}"/><circle cx="350" cy="370" r="16" fill="${color}"/><circle cx="450" cy="370" r="16" fill="${color}"/>`;
    case "heart": return `<path d="M500 790S170 590 170 360c0-190 260-210 330-40 70-170 330-150 330 40 0 230-330 430-330 430z" fill="#f26b77" stroke="#b83452" stroke-width="14"/><path d="M235 500h145l55-110 75 230 65-130h185" ${common}/>`;
    case "coins": return `<ellipse cx="500" cy="680" rx="270" ry="80" fill="#e9ae39"/><path d="M230 580v100q0 80 270 80t270-80V580" fill="#f3c85b" stroke="#a87517" stroke-width="12"/><ellipse cx="500" cy="565" rx="270" ry="80" fill="#ffd977" stroke="#a87517" stroke-width="12"/><path d="M500 495v140m-55-105q10-35 60-35t55 33q0 30-60 40t-60 40q0 40 65 40t65-38" ${common}/>`;
    case "plant": return `<path d="M500 770V420m0 175q-210 0-210-200 210 0 210 180m0-80q0-210 210-210 0 200-210 210" fill="#a5d48c" stroke="#4d9b69" stroke-width="14"/><path d="m180 780 100-90 80 55 100-130 80 80 120-140 160 225" fill="#d8e6f1" stroke="#718da8" stroke-width="15"/>`;
    case "award": return `<circle cx="500" cy="320" r="150" fill="#ffd66c" stroke="#d09a2b" stroke-width="14"/><path d="m420 440-40 310 120-80 120 80-40-310" fill="#78b7a0"/><path d="m500 220 30 60 65 10-48 46 12 65-59-31-59 31 12-65-48-46 65-10z" fill="#fff"/>`;
    case "buildings": return `<path d="M170 760V350h260v410M570 760V220h260v540" fill="#fff" stroke="${color}" stroke-width="14"/><path d="M220 420h60v70h-60zm100 0h60v70h-60zm-100 120h60v70h-60zm100 0h60v70h-60zm200-230h60v75h-60zm100 0h60v75h-60zm-100 135h60v75h-60zm100 0h60v75h-60z" fill="#9dc7d5"/>`;
    case "browser": return `<rect x="140" y="190" width="720" height="530" rx="30" fill="#fff" stroke="${color}" stroke-width="14"/><path d="M140 290h720" ${common}/><circle cx="205" cy="240" r="18" fill="#f17878"/><circle cx="265" cy="240" r="18" fill="#f3ca62"/><circle cx="325" cy="240" r="18" fill="#76c994"/><rect x="230" y="365" width="540" height="65" rx="18" fill="#d9eaf4"/><rect x="230" y="475" width="235" height="180" rx="18" fill="#c5e5d5"/><rect x="505" y="475" width="265" height="28" rx="14" fill="#9bb7c4"/><rect x="505" y="525" width="220" height="20" rx="10" fill="#c0d2d8"/>`;
    default: return `<rect x="260" y="240" width="480" height="470" rx="70" fill="#fff" stroke="${color}" stroke-width="14"/><circle cx="500" cy="420" r="105" fill="#ffd976"/><path d="M365 610h270m-215 48h160" ${common}/>`;
  }
}

function makeSvg(word: string, meaning: string, pos: string): string {
  const scene = sceneFor(word, meaning, pos);
  const hue = hash(normalizeWord(word)) % 360;
  const color = `hsl(${hue} 42% 38%)`;
  const label = escapeXml(scene.label.slice(0, 56));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" role="img" aria-label="${escapeXml(word)} — ${label}"><rect width="1000" height="1000" rx="72" fill="#f3f7f5"/><circle cx="820" cy="170" r="115" fill="hsl(${hue} 55% 90%)"/><path d="M0 805q260-130 510 0t490 0v195H0z" fill="hsl(${hue} 38% 88%)"/><g>${iconMarkup(scene.icon, color)}</g><rect x="92" y="830" width="816" height="100" rx="35" fill="#fff"/><text x="500" y="895" text-anchor="middle" font-family="Arial,sans-serif" font-size="44" font-weight="700" fill="#243b45">${label}</text></svg>`;
  if (new TextEncoder().encode(svg).length > MAX_SVG_BYTES) throw new Error("Generated visual exceeded the size limit.");
  return svg;
}

async function rest(path: string, method = "GET", body?: unknown) {
  const response = await fetch(`${PROJECT_URL}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      "Content-Type": "application/json",
      Prefer: "return=representation,resolution=merge-duplicates",
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (!response.ok) throw new Error(`Database request failed (${response.status}).`);
  return await response.json();
}

async function approvedPhoto(word: string, key: string) {
  const query = new URLSearchParams({
    select: "id,vocabulary_key,word,image_path,mime_type,alt_text,attribution_text,source_name,source_page_url,license_code,license_url",
    status: "eq.approved", is_primary: "eq.true", limit: "1",
    vocabulary_key: `eq.${key}`,
  });
  const byKey = await rest(`vocabulary_image_assets?${query}`);
  if (Array.isArray(byKey) && byKey[0]) return byKey[0];
  query.delete("vocabulary_key");
  query.set("word", `eq.${word}`);
  const byWord = await rest(`vocabulary_image_assets?${query}`);
  return Array.isArray(byWord) ? byWord[0] || null : null;
}

async function tryApprovedPhotoDiscovery(req: Request, input: Record<string, unknown>, word: string, key: string) {
  const authorization = req.headers.get("authorization") || "";
  const bearer = authorization.match(/^Bearer\s+([A-Za-z0-9._~-]{40,8192})$/i);
  const meaning = safeMeaning(input.vietnameseMeaning || input.meaning || "");
  if (!bearer || !meaning) return null;

  const sessionToken = bearer[1];
  const userCheck = await fetch(`${PROJECT_URL}/auth/v1/user`, {
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${sessionToken}`, Accept: "application/json" },
    signal: AbortSignal.timeout(8000),
  });
  if (!userCheck.ok) return null;

  const apiKey = req.headers.get("apikey") || "";
  const response = await fetch(`${PROJECT_URL}/functions/v1/discover-vocabulary-image`, {
    method: "POST",
    headers: { apikey: apiKey, Authorization: `Bearer ${sessionToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "discover_and_store", word, germanTerm: word,
      vietnameseMeaning: meaning,
      englishTerm: safeText(input.englishTerm || "", 160),
      imageSearchTerm: safeText(input.imageSearchTerm || "", 160),
    }),
    signal: AbortSignal.timeout(45_000),
  });
  if (!response.ok) return null;
  const result = await response.json();
  if (result?.success !== true) return null;
  return await approvedPhoto(word, key);
}

function responseAsset(row: Record<string, unknown>, generated: boolean) {
  if (generated) return {
    found: true, type: "sierra_svg", imageUrl: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(String(row.svg_content))}`,
    attribution: "Minh họa SIERRA", sourceUrl: null, license: null, generated: true,
  };
  const path = String(row.image_path || "").split("/").map(encodeURIComponent).join("/");
  return {
    found: true, type: "sourced_photo", imageUrl: `${PROJECT_URL}/storage/v1/object/public/${BUCKET}/${path}`,
    attribution: row.attribution_text || "", sourceUrl: row.source_page_url || row.source_url || null,
    license: row.license_code || null, generated: false,
  };
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) });
  if (req.method !== "POST") return json({ error: "POST required." }, 405, origin);
  if (!origin || !ALLOWED_ORIGINS.has(origin)) return json({ error: "Origin not allowed." }, 403, origin);
  if (!withinRateLimit(req)) return json({ error: "Rate limit exceeded." }, 429, origin);
  try {
    const raw = await req.text();
    if (new TextEncoder().encode(raw).length > 8192) return json({ error: "Request too large." }, 413, origin);
    const input = JSON.parse(raw) as Record<string, unknown>;
    const word = safeText(input?.word);
    const meaning = safeMeaning(input?.vietnameseMeaning || input?.meaning || "");
    const partOfSpeech = safeText(input?.partOfSpeech || "", 40);
    if (!word) return json({ error: "A valid German vocabulary word is required." }, 400, origin);
    const key = normalizeWord(word);

    // Approved source cache is always checked before any discovery or generation.
    const photo = await approvedPhoto(word, key);
    if (photo) return json(responseAsset(photo, false), 200, origin);

    // Signed-in members can use the existing license and Vision checked,
    // multi-provider discovery path. Guests continue to receive an SVG.
    try {
      const discovered = await tryApprovedPhotoDiscovery(req, input, word, key);
      if (discovered) return json(responseAsset(discovered, false), 200, origin);
    } catch {
      // Discovery is best effort; the deterministic fallback still guarantees a visual.
    }

    const existing = await rest(`${TABLE}?select=vocabulary_key,word,meaning,part_of_speech,svg_content,attribution_label&vocabulary_key=eq.${encodeURIComponent(key)}&limit=1`);
    if (Array.isArray(existing) && existing[0]) return json(responseAsset(existing[0], true), 200, origin);

    const svg = makeSvg(word, meaning, partOfSpeech);
    const saved = await rest(`${TABLE}?on_conflict=vocabulary_key`, "POST", {
      vocabulary_key: key, word, meaning, part_of_speech: partOfSpeech,
      source_type: "sierra_svg", mime_type: "image/svg+xml", svg_content: svg,
      attribution_label: "Minh họa SIERRA", status: "approved",
    });
    if (!Array.isArray(saved) || !saved[0]) throw new Error("Generated illustration was not persisted.");
    return json(responseAsset(saved[0], true), 200, origin);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Visual resolution failed." }, 500, origin);
  }
});

