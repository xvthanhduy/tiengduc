import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const PROJECT_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const BUCKET = "vocabulary-images";
const TABLE = "sierra_visual_assets";
const MAX_TERM = 80;
const MAX_SVG_BYTES = 48_000;
const TEMPLATE_VERSION = 2;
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
  const originalKey = normalizeWord(word);
  const key = originalKey.replace(/^(der|die|das|ein|eine)-/, "");
  const meaningKey = normalizeWord(meaning);
  const exact: Record<string, Scene> = {
    haus: { label: "Haus", icon: "house", category: "place" },
    auto: { label: "Auto", icon: "car", category: "object" },
    leasen: { label: "Auto gegen Vertrag nutzen", icon: "lease", category: "finance" },
    mieten: { label: "Mieten", icon: "lease", category: "finance" },
    detailliert: { label: "Genau hinsehen", icon: "magnifier", category: "concept" },
    detailiert: { label: "Genau hinsehen", icon: "magnifier", category: "concept" },
    verderblich: { label: "Frisch und schnell verdorben", icon: "perishable", category: "food" },
    firmeninhaber: { label: "Ein Unternehmen führen", icon: "company-owner", category: "person" },
    unternehmer: { label: "Ein Unternehmen führen", icon: "company-owner", category: "person" },
    unerheblich: { label: "Kleiner Makel, Ergebnis bleibt gut", icon: "insignificant", category: "concept" },
    unbestreitbar: { label: "Eindeutig bewiesen", icon: "undeniable", category: "concept" },
    zugegebenermassen: { label: "Etwas ehrlich einräumen", icon: "admission", category: "action" },
    beneiden: { label: "Jemanden um etwas beneiden", icon: "envy", category: "emotion" },
    beschildern: { label: "Ein Schild aufstellen", icon: "signpost", category: "action" },
    scherz: { label: "Ein Witz bringt alle zum Lachen", icon: "joke", category: "emotion" },
    fahrrad: { label: "Fahrrad", icon: "bike", category: "object" },
    einbussen: { label: "Etwas verlieren", icon: "loss", category: "action" },
    eingeschlichen: { label: "Leise hineinschleichen", icon: "sneak", category: "action" },
    eingehenden: { label: "Etwas kommt herein", icon: "incoming", category: "action" },
    extern: { label: "Außerhalb des Hauses", icon: "outside", category: "place" },
    instandhaltung: { label: "Etwas reparieren und erhalten", icon: "maintenance", category: "action" },
    kostengunstig: { label: "Geld sparen beim Einkaufen", icon: "economical", category: "finance" },
    larmgeplagt: { label: "Von Lärm gestört", icon: "noise", category: "emotion" },
    "live-ubertragungen": { label: "Live senden", icon: "broadcast", category: "technology" },
    "preis-leistungs-verhaltnis": { label: "Preis und Qualität abwägen", icon: "value", category: "concept" },
    staatskasse: { label: "Geld der Regierung", icon: "treasury", category: "finance" },
    stimmengemurmel: { label: "Viele Stimmen reden leise", icon: "murmur", category: "sound" },
    wehren: { label: "Sich vor etwas schützen", icon: "defend", category: "action" },
    wohnraummangel: { label: "Viele Menschen, kaum freie Wohnungen", icon: "housing-shortage", category: "place" },
    wohnungsbesichtigung: { label: "Eine Wohnung gemeinsam ansehen", icon: "viewing", category: "place" },
    schmetterling: { label: "Schmetterling", icon: "butterfly", category: "animal" },
    hund: { label: "Hund", icon: "dog", category: "animal" },
    katze: { label: "Katze", icon: "cat", category: "animal" },
    buch: { label: "Buch", icon: "book", category: "object" },
    herzinfarkt: { label: "Herzgesundheit", icon: "heart", category: "health" },
    schadigen: { label: "Beschädigen", icon: "plant", category: "action" },
    wertschatzung: { label: "Wertschätzung", icon: "award", category: "emotion" },
    website: { label: "Website", icon: "browser", category: "technology" },
  };
  const meaningScenes: Array<[RegExp, Scene]> = [
    [/(khong-quan-trong|khong-dang-ke|khong-y-nghia)/, { label: "Kleiner Makel, Ergebnis bleibt gut", icon: "insignificant", category: "concept" }],
    [/(thua-nhan|cong-nhan|that-ra-dung)/, { label: "Etwas ehrlich einräumen", icon: "admission", category: "action" }],
    [/(ghen-ti|ganh-ti)/, { label: "Jemanden um etwas beneiden", icon: "envy", category: "emotion" }],
    [/(dat-bien|bien-hieu|ky-hieu)/, { label: "Ein Schild aufstellen", icon: "signpost", category: "action" }],
    [/(bao-tri|sua-chua|duy-tri)/, { label: "Etwas reparieren und erhalten", icon: "maintenance", category: "action" }],
    [/(tiet-kiem-chi-phi|gia-re|chi-phi-thap)/, { label: "Geld sparen beim Einkaufen", icon: "economical", category: "finance" }],
    [/(phat-truc-tiep|phat-song)/, { label: "Live senden", icon: "broadcast", category: "technology" }],
    [/(tieng-noi|noi-chuyen-nho)/, { label: "Viele Stimmen reden leise", icon: "murmur", category: "sound" }],
    [/(xem-nha|xem-can-ho)/, { label: "Eine Wohnung gemeinsam ansehen", icon: "viewing", category: "place" }],
    [/(thieu-hut-khong-gian-song|thieu-nha)/, { label: "Viele Menschen, kaum freie Wohnungen", icon: "housing-shortage", category: "place" }],
    [/(doi-pho|chong-lai|tu-ve)/, { label: "Sich vor etwas schützen", icon: "defend", category: "action" }],
    [/(mat-di|tu-bo|that-thoat)/, { label: "Etwas verlieren", icon: "loss", category: "action" }],
    [/(chi-tiet|cu-the)/, { label: "Genau hinsehen", icon: "magnifier", category: "concept" }],
    [/(de-hu|nhanh-hong|de-thoi)/, { label: "Frisch und schnell verdorben", icon: "perishable", category: "food" }],
  ];
  const hit = exact[key] || exact[originalKey] || meaningScenes.find(([pattern]) => pattern.test(meaningKey))?.[1];
  if (hit) return hit;
  const kind = pos.toLocaleLowerCase("de-DE");
  if (/verb|aktion|tätigkeit/.test(kind)) return { label: "Handlung", icon: "action", category: "action" };
  if (/person|beruf|occupation/.test(kind)) return { label: "Person bei der Arbeit", icon: "company-owner", category: "person" };
  if (/ort|place|stadt|land/.test(kind)) return { label: "Ein Ort mit Menschen", icon: "place", category: "place" };
  if (/gefühl|emotion/.test(kind)) return { label: "Ein Gefühl zwischen Menschen", icon: "emotion", category: "emotion" };
  if (/finanz|geld|wirtschaft/.test(kind)) return { label: "Geld und Entscheidung", icon: "economical", category: "finance" };
  if (/gesund|medizin/.test(kind)) return { label: "Gesundheit", icon: "heart", category: "health" };
  if (/adj|adverb|abstrakt|abstract|tính từ/.test(kind)) return { label: meaning || "Begriff", icon: "insignificant", category: "concept" };
  return { label: meaning || word, icon: "object", category: "object" };
}

function iconMarkup(name: string, color: string): string {
  const common = `fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"`;
  switch (name) {
    case "house": return `<path d="M190 360 500 120l310 240v370H190z" fill="#fff" stroke="${color}" stroke-width="14"/><path d="M440 730V500h120v230M300 430h90v90h-90zM610 430h90v90h-90z" ${common}/>`;
    case "car": case "lease": return `<path d="m190 520 60-170q18-48 75-48h350q50 0 74 50l66 168v175H190z" fill="#fff" stroke="${color}" stroke-width="14"/><path d="m300 355-45 150h470l-54-150z" fill="#cde9f5" stroke="${color}" stroke-width="10"/><circle cx="330" cy="700" r="58" fill="#31415b"/><circle cx="700" cy="700" r="58" fill="#31415b"/>${name === "lease" ? `<rect x="380" y="180" width="240" height="145" rx="15" fill="#fff4c2" stroke="${color}" stroke-width="12"/><path d="M430 225h140m-140 38h95" ${common}/>` : ""}`;
    case "magnifier": return `<rect x="200" y="250" width="440" height="450" rx="28" fill="#fff" stroke="${color}" stroke-width="14"/><path d="M300 360h240m-240 90h170m-170 90h210" ${common}/><circle cx="670" cy="590" r="150" fill="#d9efff" fill-opacity=".8" stroke="${color}" stroke-width="22"/><path d="m780 700 125 125" stroke="${color}" stroke-width="54" stroke-linecap="round"/><circle cx="670" cy="590" r="58" fill="#f3c65e"/><path d="M640 590h60m-30-30v60" stroke="#fff" stroke-width="14" stroke-linecap="round"/>`;
    case "perishable": return `<path d="M210 660q0-250 290-250t290 250v90H210z" fill="#f1d7a6" stroke="${color}" stroke-width="14"/><path d="M250 650h500" stroke="${color}" stroke-width="14"/><circle cx="390" cy="555" r="78" fill="#f27062"/><path d="M375 476q35-55 82-24-20 52-82 24z" fill="#67a975"/><circle cx="590" cy="565" r="72" fill="#f6c94e"/><path d="M585 493q15-48 58-38-4 43-58 38z" fill="#67a975"/><circle cx="730" cy="300" r="116" fill="#fff" stroke="${color}" stroke-width="14"/><path d="M730 220v86l55 34" ${common}/><path d="m650 372 160-160" stroke="#e78a68" stroke-width="15" stroke-linecap="round"/>`;
    case "bike": return '<circle cx="290" cy="680" r="132" fill="#fff" stroke="' + color + '" stroke-width="22"/><circle cx="710" cy="680" r="132" fill="#fff" stroke="' + color + '" stroke-width="22"/><path d="m290 680 170-270 150 270H290l98-155h220m-100-115h110m-35 0 75 48m-435 377h460" fill="none" stroke="' + color + '" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/><circle cx="460" cy="410" r="30" fill="#e8b443"/>';
    case "insignificant": return '<rect x="220" y="205" width="520" height="590" rx="38" fill="#fff" stroke="' + color + '" stroke-width="18"/><path d="M320 340h315M320 415h180M320 490h230" stroke="#b9cbd0" stroke-width="20" stroke-linecap="round"/><path d="m330 665 90 85 210-225" fill="none" stroke="#4fbd85" stroke-width="42" stroke-linecap="round" stroke-linejoin="round"/><circle cx="690" cy="275" r="28" fill="#ef7969"/><circle cx="690" cy="275" r="78" fill="none" stroke="#e89b74" stroke-width="14" stroke-dasharray="14 18"/>';
    case "undeniable": return '<rect x="210" y="190" width="580" height="620" rx="34" fill="#fff" stroke="' + color + '" stroke-width="18"/><path d="M315 330h360M315 410h250M315 495h315" stroke="#b8c9d0" stroke-width="22" stroke-linecap="round"/><circle cx="500" cy="640" r="122" fill="#d8f1df" stroke="#5a9f72" stroke-width="12"/><path d="m430 640 52 54 105-122" fill="none" stroke="#39845c" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/>';
    case "admission": return '<circle cx="330" cy="350" r="82" fill="#edc29e"/><path d="M205 760q8-285 125-285t125 285" fill="#6688a4"/><path d="M325 525q-82 45-72 130m77-130q80 44 80 120" fill="none" stroke="#edc29e" stroke-width="32" stroke-linecap="round"/><circle cx="700" cy="390" r="76" fill="#e9bd98"/><path d="M595 760q10-250 105-250t105 250" fill="#507c9a"/><path d="M150 130h650q42 0 42 42v135q0 42-42 42H500l-85 72v-72H150q-42 0-42-42V172q0-42 42-42z" fill="#fff" stroke="' + color + '" stroke-width="15"/><path d="m335 245 70 68 145-150" fill="none" stroke="#53a978" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"/>';
    case "company-owner": return '<rect x="545" y="225" width="280" height="260" rx="20" fill="#d9edf3" stroke="' + color + '" stroke-width="14"/><path d="M575 425h220M615 370h48v55h-48m90-105h46v105h-46" fill="#78ad98"/><circle cx="330" cy="310" r="86" fill="#efc5a4"/><path d="M205 760q8-300 125-300t125 300z" fill="#315b83"/><path d="M280 475h100l-50 90z" fill="#fff"/><rect x="145" y="730" width="700" height="54" rx="18" fill="#8b6e58"/><rect x="200" y="650" width="225" height="90" rx="14" fill="#25354b"/><rect x="222" y="667" width="180" height="54" rx="8" fill="#bfe6ee"/><path d="M520 595h245" stroke="#6b8d9d" stroke-width="14" stroke-linecap="round"/>';
    case "envy": return '<circle cx="300" cy="360" r="72" fill="#efc5a4"/><path d="M190 760q8-270 110-270t110 270z" fill="#6d8eaa"/><path d="M380 540q80-80 130 0" fill="none" stroke="' + color + '" stroke-width="18" stroke-linecap="round"/><circle cx="690" cy="350" r="75" fill="#e8bc98"/><path d="M570 760q8-280 120-280t120 280z" fill="#4f7896"/><path d="m690 220 27 55 62 9-45 43 11 61-55-29-55 29 11-61-45-43 62-9z" fill="#ffd45f" stroke="#d09d39" stroke-width="10"/><path d="m385 364 166-5" stroke="#e79d42" stroke-width="10" stroke-dasharray="16 16"/><path d="M330 350h85" stroke="' + color + '" stroke-width="12" stroke-linecap="round"/>';
    case "signpost": return '<path d="M520 260v530" stroke="#795d43" stroke-width="32" stroke-linecap="round"/><path d="M470 330H170v-145h300l-58 72zM555 465h285v-145H555l58 72z" fill="#74b8a0" stroke="' + color + '" stroke-width="15" stroke-linejoin="round"/><path d="M235 258h150M620 393h155" stroke="#fff" stroke-width="16" stroke-linecap="round"/><circle cx="310" cy="660" r="55" fill="#efc5a4"/><path d="M220 800q6-190 90-190t90 190" fill="#597c9b"/><path d="m355 625 100-145" stroke="#efc5a4" stroke-width="28" stroke-linecap="round"/>';
    case "joke": return '<circle cx="330" cy="385" r="88" fill="#efc5a4"/><path d="M205 785q8-280 125-280t125 280z" fill="#6c9a85"/><path d="M290 405q40 60 80 0" fill="none" stroke="#754c46" stroke-width="15" stroke-linecap="round"/><path d="M570 785q8-280 115-280t115 280z" fill="#597c9b"/><circle cx="685" cy="385" r="82" fill="#e8bd99"/><path d="M650 412q35 55 72-5" fill="none" stroke="#754c46" stroke-width="16" stroke-linecap="round"/><path d="M160 170h650q35 0 35 35v155q0 35-35 35H500l-65 65v-65H160q-35 0-35-35V205q0-35 35-35z" fill="#fff" stroke="' + color + '" stroke-width="14"/><path d="m325 278 45-35 45 35-45 35z" fill="#f3c967"/><path d="M805 465q75 35 0 70m30-122q110 52 0 104" fill="none" stroke="#e4a744" stroke-width="14" stroke-linecap="round"/>';
    case "loss": return '<path d="M240 355q260-185 520 0v355q-260 185-520 0z" fill="#a96e48" stroke="' + color + '" stroke-width="18"/><path d="M255 420q245 145 490 0M255 650q245-145 490 0" fill="none" stroke="#e5bc78" stroke-width="20"/><circle cx="370" cy="500" r="44" fill="#f5cd58" stroke="#a97828" stroke-width="8"/><circle cx="510" cy="530" r="44" fill="#f5cd58" stroke="#a97828" stroke-width="8"/><path d="m640 500 95 105m-95 0 95-105" stroke="#e17668" stroke-width="22" stroke-linecap="round"/><path d="M500 270v-105m-48 55 48-55 48 55" fill="none" stroke="#cf6f61" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>';
    case "sneak": return '<path d="M600 185h245v610H600z" fill="#e7d6b7" stroke="' + color + '" stroke-width="16"/><path d="M655 235h145v560H655z" fill="#455b72"/><circle cx="310" cy="425" r="72" fill="#efc5a4"/><path d="M250 480q125-65 195 30l115 145-65 55-145-90-80 95-75-40 90-130-75-40z" fill="#547b98"/><path d="m300 710-95 65m205-50 100 50" stroke="#364d61" stroke-width="30" stroke-linecap="round"/><path d="M205 325q-80-55 0-110m90 155q-60-58 0-112" fill="none" stroke="#899eab" stroke-width="16" stroke-linecap="round"/><circle cx="805" cy="270" r="45" fill="#f4cd6d"/>';
    case "incoming": return '<path d="M200 480h600v270H200z" fill="#e8d3ac" stroke="' + color + '" stroke-width="18"/><path d="M245 500h510v205H245z" fill="#fff"/><path d="M500 165v335m-95-92 95 95 95-95" fill="none" stroke="#4b9b78" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/><path d="m310 560 190 130 190-130" fill="#d8edf1" stroke="#628a9a" stroke-width="14" stroke-linejoin="round"/>';
    case "outside": return '<path d="M145 350 360 190l215 160v370H145z" fill="#fff" stroke="' + color + '" stroke-width="18"/><path d="M310 720V500h100v220M195 400h75v72h-75z" fill="#b9dfd1" stroke="' + color + '" stroke-width="12"/><path d="M620 240v530" stroke="#bc9a69" stroke-width="14" stroke-dasharray="24 22"/><circle cx="740" cy="490" r="62" fill="#efc5a4"/><path d="M650 770q5-215 90-215t90 215" fill="#5e809a"/><path d="M620 320h220" stroke="#d8a349" stroke-width="16" marker-end="none"/>';
    case "maintenance": return '<path d="M175 430 500 185l325 245v350H175z" fill="#fff" stroke="' + color + '" stroke-width="18"/><path d="M425 780V560h150v220" fill="#c6e5da" stroke="' + color + '" stroke-width="12"/><circle cx="330" cy="500" r="60" fill="#efc5a4"/><path d="M250 780q5-220 80-220t80 220" fill="#587c99"/><path d="m385 570 82-160" stroke="#efc5a4" stroke-width="25" stroke-linecap="round"/><path d="m710 490 70 70m-110 0 70-70m-48-40 80 80m-80 0 80-80" stroke="#d38a46" stroke-width="24" stroke-linecap="round"/><circle cx="700" cy="580" r="45" fill="none" stroke="#d38a46" stroke-width="18"/>';
    case "economical": return '<path d="M180 405h630l-70 250H270z" fill="#d9ecf0" stroke="' + color + '" stroke-width="16"/><path d="M275 650 220 765h520" fill="none" stroke="' + color + '" stroke-width="18" stroke-linecap="round"/><circle cx="335" cy="765" r="42" fill="#44576a"/><circle cx="675" cy="765" r="42" fill="#44576a"/><path d="M340 300h260l55 100H285z" fill="#fff" stroke="#6b8f9d" stroke-width="14"/><text x="470" y="370" text-anchor="middle" font-family="Arial,sans-serif" font-size="46" font-weight="700" fill="#3d7c62">€</text><path d="M740 220v135m-55-55 55 55 55-55" fill="none" stroke="#4a9d76" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>';
    case "noise": return '<circle cx="490" cy="380" r="94" fill="#efc5a4"/><path d="M335 780q10-300 155-300t155 300z" fill="#587c99"/><path d="M405 360q80-55 160 0M390 410q-55 25-45 85m280-85q55 25 45 85" fill="none" stroke="#e5a647" stroke-width="18" stroke-linecap="round"/><path d="M185 250q-90 95 0 190m630-190q90 95 0 190M110 180q-145 160 0 320m780-320q145 160 0 320" fill="none" stroke="#d97767" stroke-width="18" stroke-linecap="round"/><path d="M435 385h24m85 0h24" stroke="' + color + '" stroke-width="16" stroke-linecap="round"/>';
    case "broadcast": return '<rect x="165" y="270" width="390" height="360" rx="28" fill="#263d55" stroke="' + color + '" stroke-width="18"/><rect x="205" y="315" width="310" height="270" rx="14" fill="#bfe6ef"/><circle cx="360" cy="450" r="78" fill="#edc5a4"/><path d="M260 590q8-115 100-115t100 115" fill="#4d829b"/><circle cx="452" cy="335" r="19" fill="#ed6d65"/><text x="405" y="385" font-family="Arial,sans-serif" font-size="42" font-weight="700" fill="#d64c4a">LIVE</text><path d="M610 350q95 100 0 200m70-270q160 170 0 340" fill="none" stroke="' + color + '" stroke-width="20" stroke-linecap="round"/><circle cx="755" cy="690" r="35" fill="#f0c968"/><circle cx="855" cy="690" r="35" fill="#f0c968"/>';
    case "value": return '<path d="M500 260v430M315 750h370M255 365h490" stroke="' + color + '" stroke-width="22" stroke-linecap="round"/><circle cx="500" cy="235" r="45" fill="#d7aa48"/><path d="m255 365-115 220h230zM745 365 630 585h230z" fill="#d9edf1" stroke="#628a9a" stroke-width="14" stroke-linejoin="round"/><path d="M165 590q90 80 180 0m375 0q90 80 180 0" fill="none" stroke="#628a9a" stroke-width="16"/><circle cx="255" cy="530" r="52" fill="#f1ca58"/><path d="m745 470 18 38 42 6-30 29 7 42-37-20-37 20 7-42-30-29 42-6z" fill="#76b895"/>';
    case "treasury": return '<path d="M150 360 500 180l350 180z" fill="#e9d7ae" stroke="' + color + '" stroke-width="18"/><path d="M210 390h580v55H210z" fill="#f3e7cd" stroke="' + color + '" stroke-width="14"/><path d="M250 450v245m165-245v245m170-245v245m165-245v245M190 710h620v70H190z" fill="#fff" stroke="' + color + '" stroke-width="16"/><rect x="600" y="535" width="145" height="135" rx="24" fill="#a6c8d2" stroke="#587b8a" stroke-width="14"/><circle cx="673" cy="602" r="35" fill="#f2c85d"/>';
    case "murmur": return '<circle cx="285" cy="500" r="60" fill="#efc5a4"/><circle cx="500" cy="470" r="65" fill="#e8bd99"/><circle cx="715" cy="500" r="60" fill="#efc5a4"/><path d="M190 790q5-210 95-210t95 210m20 0q5-235 100-235t100 235m20 0q5-210 95-210t95 210" fill="#6889a2"/><path d="M190 250h200q25 0 25 25v70q0 25-25 25h-70l-45 42v-42h-85q-25 0-25-25v-70q0-25 25-25zm260-85h260q25 0 25 25v70q0 25-25 25h-95l-48 42v-42h-117q-25 0-25-25v-70q0-25 25-25z" fill="#fff" stroke="' + color + '" stroke-width="12"/><path d="M110 430q-50 70 0 140m780-140q50 70 0 140" fill="none" stroke="#8aadb6" stroke-width="14" stroke-linecap="round"/>';
    case "defend": return '<circle cx="280" cy="370" r="70" fill="#efc5a4"/><path d="M180 780q5-280 100-280t100 280" fill="#587c99"/><path d="M600 280 790 350v190q-20 150-190 235Q430 690 410 540V350z" fill="#72a98e" stroke="' + color + '" stroke-width="18"/><path d="m535 530 55 55 105-130" fill="none" stroke="#fff" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"/><path d="M145 335h230m-65-65 65 65-65 65M150 475h210" fill="none" stroke="#d47a65" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/><path d="m360 305 50 30-50 30m-5 80 50 30-50 30" fill="none" stroke="#d47a65" stroke-width="12"/>';
    case "housing-shortage": return '<path d="M540 230h290v560H540z" fill="#fff" stroke="' + color + '" stroke-width="18"/><path d="M590 295h70v80h-70zm120 0h70v80h-70zm-120 130h70v80h-70zm120 0h70v80h-70zm-120 130h70v80h-70z" fill="#b5d5dc"/><path d="M710 555h70v80h-70z" fill="#f5d16d"/><circle cx="185" cy="520" r="48" fill="#efc5a4"/><circle cx="320" cy="500" r="48" fill="#e8bd99"/><circle cx="445" cy="525" r="48" fill="#efc5a4"/><path d="M120 790q5-185 65-185t65 185m5 0q5-200 65-200t65 200m5 0q5-185 60-185t60 185" fill="#607f99"/><path d="M165 410h290" stroke="#d87868" stroke-width="14" stroke-dasharray="18 20"/>';
    case "viewing": return '<path d="M470 350 700 185l230 165v390H470z" fill="#fff" stroke="' + color + '" stroke-width="16"/><path d="M650 740V515h100v225M520 410h70v75h-70zM790 410h70v75h-70z" fill="#c9e7db" stroke="#618b7f" stroke-width="12"/><circle cx="215" cy="405" r="62" fill="#efc5a4"/><circle cx="355" cy="415" r="62" fill="#e8bd99"/><path d="M125 760q5-230 90-230t90 230m-10 0q5-220 90-220t90 220" fill="#587c99"/><path d="m340 600 125 90" stroke="#d4a84d" stroke-width="18" stroke-linecap="round"/><circle cx="330" cy="585" r="35" fill="none" stroke="#d4a84d" stroke-width="14"/><path d="M210 190h190q25 0 25 25v65q0 25-25 25H310l-45 35v-35h-55q-25 0-25-25v-65q0-25 25-25z" fill="#eaf5f7" stroke="' + color + '" stroke-width="10"/>';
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

    const existing = await rest(`${TABLE}?select=vocabulary_key,word,meaning,part_of_speech,svg_content,attribution_label,template_version&vocabulary_key=eq.${encodeURIComponent(key)}&limit=1`);
    if (Array.isArray(existing) && existing[0] && Number(existing[0].template_version) === TEMPLATE_VERSION) {
      return json(responseAsset(existing[0], true), 200, origin);
    }

    const svg = makeSvg(word, meaning, partOfSpeech);
    const saved = await rest(`${TABLE}?on_conflict=vocabulary_key`, "POST", {
      vocabulary_key: key, word, meaning, part_of_speech: partOfSpeech,
      source_type: "sierra_svg", mime_type: "image/svg+xml", svg_content: svg,
      attribution_label: "Minh họa SIERRA", status: "approved", template_version: TEMPLATE_VERSION,
    });
    if (!Array.isArray(saved) || !saved[0]) throw new Error("Generated illustration was not persisted.");
    return json(responseAsset(saved[0], true), 200, origin);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Visual resolution failed." }, 500, origin);
  }
});

