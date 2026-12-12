import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const PROJECT_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const BUCKET = "vocabulary-images";
const TABLE = "sierra_visual_assets";
const MAX_TERM = 80;
const MAX_SVG_BYTES = 48_000;
const TEMPLATE_VERSION = 3;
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

function safeExample(value: unknown): string {
  if (typeof value !== "string") return "";
  const text = value.normalize("NFC").trim();
  if (!text || text.length > 320 || !/^[\p{L}\p{M}\p{N}\s.,;:!?()/'’"‘’\-–]+$/u.test(text)) return "";
  return text;
}

async function verifySignedInUser(req: Request): Promise<string | null> {
  const authorization = req.headers.get("authorization") || "";
  const bearer = authorization.match(/^Bearer\s+([A-Za-z0-9._~-]{40,8192})$/i);
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
  if (!bearer || !anonKey || !PROJECT_URL) return null;

  try {
    const response = await fetch(`${PROJECT_URL}/auth/v1/user`, {
      method: "GET",
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${bearer[1]}`,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;
    const user = await response.json();
    return user && typeof user.id === "string" && user.id ? user.id : null;
  } catch {
    return null;
  }
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function consumeDistributedRateLimit(scope: string, limit: number): Promise<boolean> {
  const scopeHash = await sha256Hex(scope);
  const response = await fetch(`${PROJECT_URL}/rest/v1/rpc/consume_sierra_visual_rate_limit`, {
    method: "POST",
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ p_scope_hash: scopeHash, p_limit: limit, p_window_seconds: 60 }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("Rate limit service unavailable.");
  const allowed = await response.json();
  if (typeof allowed !== "boolean") throw new Error("Invalid rate limit response.");
  return allowed;
}

function hash(text: string): number {
  let h = 2166136261;
  for (const char of text) h = Math.imul(h ^ char.codePointAt(0)!, 16777619);
  return h >>> 0;
}

type Scene = { label: string; icon: string; category: string };

function sceneFor(word: string, meaning: string, pos: string, example = ""): Scene {
  const originalKey = normalizeWord(word);
  const key = originalKey.replace(/^(der|die|das|ein|eine)-/, "");
  const meaningKey = normalizeWord(meaning);
  const exampleKey = normalizeWord(example);
  const exact: Record<string, Scene> = {
    haus: { label: "Ein Zuhause mit Dach, Tür und Fenstern", icon: "house", category: "place" },
    auto: { label: "Ein Auto im Straßenverkehr", icon: "car", category: "object" },
    leasen: { label: "Auto, Vertrag und Schlüsselübergabe", icon: "lease", category: "finance" },
    mieten: { label: "Auto, Vertrag und Schlüsselübergabe", icon: "lease", category: "finance" },
    detailliert: { label: "Ein Dokument genau untersuchen", icon: "magnifier", category: "concept" },
    detailiert: { label: "Ein Dokument genau untersuchen", icon: "magnifier", category: "concept" },
    verderblich: { label: "Lebensmittel, die schlecht werden können", icon: "perishable", category: "food" },
    firmeninhaber: { label: "Unternehmer am Schreibtisch im Büro", icon: "company-owner", category: "person" },
    unternehmer: { label: "Unternehmer am Schreibtisch im Büro", icon: "company-owner", category: "person" },
    unerheblich: { label: "Winziger Makel, wichtiges Ergebnis bleibt gut", icon: "insignificant", category: "concept" },
    unbestreitbar: { label: "Ein Beleg macht die Aussage eindeutig", icon: "undeniable", category: "concept" },
    zugegebenermassen: { label: "Im Gespräch etwas ehrlich einräumen", icon: "admission", category: "action" },
    beneiden: { label: "Jemand wünscht sich, was der andere besitzt", icon: "envy", category: "emotion" },
    beschildern: { label: "Ein Wegweiser wird aufgestellt", icon: "signpost", category: "action" },
    scherz: { label: "Ein Witz bringt Menschen zum Lachen", icon: "joke", category: "emotion" },
    fahrrad: { label: "Fahrrad mit Rädern, Rahmen und Lenker", icon: "bike", category: "object" },
    einbussen: { label: "Münzen gehen aus einem Geldbeutel verloren", icon: "loss", category: "action" },
    eingeschlichen: { label: "Jemand schleicht leise durch eine Tür", icon: "sneak", category: "action" },
    eingehenden: { label: "Eine Nachricht kommt im Postfach an", icon: "incoming", category: "action" },
    extern: { label: "Eine Person befindet sich außerhalb des Hauses", icon: "outside", category: "place" },
    instandhaltung: { label: "Eine Fachkraft repariert ein Gebäude", icon: "maintenance", category: "action" },
    kostengunstig: { label: "Beim Einkauf Geld sparen", icon: "economical", category: "finance" },
    larmgeplagt: { label: "Eine Person schützt sich vor Straßenlärm", icon: "noise", category: "emotion" },
    "live-ubertragungen": { label: "Eine Kamera sendet live an Zuschauer", icon: "broadcast", category: "technology" },
    "preis-leistungs-verhaltnis": { label: "Preis und Qualität werden abgewogen", icon: "value", category: "concept" },
    staatskasse: { label: "Staatliches Gebäude mit sicher verwahrtem Geld", icon: "treasury", category: "finance" },
    stimmengemurmel: { label: "Viele Menschen sprechen leise miteinander", icon: "murmur", category: "sound" },
    wehren: { label: "Ein Schutzschild hält eine Gefahr ab", icon: "defend", category: "action" },
    wohnraummangel: { label: "Viele Wohnungssuchende, kaum freie Türen", icon: "housing-shortage", category: "place" },
    wohnungsbesichtigung: { label: "Interessenten sehen mit einem Makler eine Wohnung an", icon: "viewing", category: "place" },
    schmetterling: { label: "Schmetterling mit geöffneten Flügeln", icon: "butterfly", category: "animal" },
    hund: { label: "Hund", icon: "dog", category: "animal" },
    katze: { label: "Katze", icon: "cat", category: "animal" },
    buch: { label: "Aufgeschlagenes Buch", icon: "book", category: "object" },
    herzinfarkt: { label: "Herz und medizinische Hilfe", icon: "heart", category: "health" },
    schadigen: { label: "Eine Pflanze wird sichtbar beschädigt", icon: "plant", category: "action" },
    wertschatzung: { label: "Eine Person wird gelobt und ausgezeichnet", icon: "appreciation", category: "emotion" },
    website: { label: "Eine Website auf einem Computerbildschirm", icon: "browser", category: "technology" },
    apfel: { label: "Ein reifer Apfel am Zweig", icon: "apple", category: "food" },
    vogel: { label: "Ein Vogel sitzt auf einem Ast", icon: "bird", category: "animal" },
    blume: { label: "Eine blühende Pflanze im Beet", icon: "flower", category: "nature" },
    baum: { label: "Ein ausgewachsener Baum", icon: "tree", category: "nature" },
    wasser: { label: "Wasser fließt als Welle und Tropfen", icon: "water", category: "nature" },
    pferd: { label: "Ein Pferd auf einer Wiese", icon: "horse", category: "animal" },
    fisch: { label: "Ein Fisch schwimmt im Wasser", icon: "fish", category: "animal" },
    elefant: { label: "Ein Elefant mit Rüssel", icon: "elephant", category: "animal" },
    lowe: { label: "Ein Löwe mit Mähne", icon: "lion", category: "animal" },
    tiger: { label: "Ein Tiger mit Streifen", icon: "tiger", category: "animal" },
    biene: { label: "Eine Biene fliegt zur Blüte", icon: "bee", category: "animal" },
    ameise: { label: "Eine Ameise trägt ein Blatt", icon: "ant", category: "animal" },
    schlussel: { label: "Ein Schlüssel öffnet eine Tür", icon: "key", category: "object" },
    tisch: { label: "Ein Tisch mit vier Beinen", icon: "table", category: "object" },
    stuhl: { label: "Ein Stuhl mit Lehne", icon: "chair", category: "object" },
    fenster: { label: "Ein geöffnetes Fenster", icon: "window", category: "object" },
    tur: { label: "Eine Tür mit Klinke", icon: "door", category: "object" },
    sonne: { label: "Die Sonne scheint am Himmel", icon: "sun", category: "nature" },
    mond: { label: "Der Mond am Abendhimmel", icon: "moon", category: "nature" },
    stern: { label: "Ein heller Stern am Nachthimmel", icon: "star", category: "nature" },
    hausaufgabe: { label: "Ein Schüler bearbeitet eine Aufgabe", icon: "homework", category: "education" },
    abbuchung: { label: "Geld wird vom Bankkonto abgebucht", icon: "debit", category: "finance" },
    albtraum: { label: "Eine Person wacht aus einem Albtraum auf", icon: "nightmare", category: "emotion" },
    ausgiebig: { label: "Ein Thema wird gründlich untersucht", icon: "comprehensive", category: "concept" },
    beeintrachtigen: { label: "Ein Hindernis erschwert den Weg", icon: "obstacle", category: "action" },
    beeintrachtigt: { label: "Ein Weg ist durch ein Hindernis erschwert", icon: "obstacle", category: "concept" },
    begleitgerausche: { label: "Störgeräusche begleiten ein Gespräch", icon: "ambient-noise", category: "sound" },
    beziehen: { label: "Ein Paket wird entgegengenommen", icon: "receive", category: "action" },
    blattern: { label: "Eine Person blättert im Buch", icon: "page-turn", category: "action" },
    gelander: { label: "Ein Handlauf entlang einer Treppe", icon: "railing", category: "object" },
    dauerauftrag: { label: "Eine Bank überweist regelmäßig Geld", icon: "standing-order", category: "finance" },
    gletscher: { label: "Ein Gletscher zwischen Berggipfeln", icon: "glacier", category: "nature" },
    ozean: { label: "Wellen und ein Boot auf dem Ozean", icon: "ocean", category: "nature" },
    dreiecke: { label: "Drei klar erkennbare Dreiecke", icon: "triangles", category: "education" },
    stabilitat: { label: "Ein Bauwerk steht sicher und im Gleichgewicht", icon: "stability", category: "concept" },
    vereinbarkeit: { label: "Arbeit und Familie auf einer Waage", icon: "balance", category: "concept" },
    endgultig: { label: "Ein Vertrag wird unterschrieben und abgeschlossen", icon: "final", category: "action" },
    exotisch: { label: "Eine ungewöhnliche Pflanze aus den Tropen", icon: "tropical", category: "nature" },
    gewinnbringende: { label: "Ein Geschäft erzielt Gewinn", icon: "profit", category: "finance" },
    institution: { label: "Ein öffentliches Gebäude mit Eingang", icon: "institution", category: "place" },
    interaktion: { label: "Zwei Menschen tauschen sich aus", icon: "interaction", category: "social" },
    lieferverzogerung: { label: "Ein Paket kommt später als geplant", icon: "delivery-delay", category: "action" },
    oberflachlich: { label: "Nur die äußere Oberfläche wird betrachtet", icon: "surface", category: "concept" },
    reichweite: { label: "Ein Funksignal reicht bis zu entfernten Orten", icon: "range", category: "technology" },
    richtig: { label: "Eine Antwort ist richtig und wird abgehakt", icon: "correct", category: "concept" },
    rutsche: { label: "Ein Kind rutscht auf einer Rutsche", icon: "slide", category: "object" },
    schausteller: { label: "Ein Künstler tritt auf einem Jahrmarkt auf", icon: "performer", category: "person" },
    sesshaft: { label: "Eine Familie lebt dauerhaft in einem Zuhause", icon: "settled", category: "place" },
    telenovela: { label: "Eine dramatische Szene auf dem Fernsehbildschirm", icon: "telenovela", category: "media" },
    tippen: { label: "Eine Person tippt auf einer Tastatur", icon: "typing", category: "action" },
    umstandlich: { label: "Ein unnötig verschlungener Weg zum Ziel", icon: "complicated", category: "concept" },
    unbeschwert: { label: "Eine Person genießt einen unbeschwerten Tag", icon: "carefree", category: "emotion" },
    verabredung: { label: "Zwei Personen treffen sich zur vereinbarten Zeit", icon: "meeting", category: "social" },
    vorfinden: { label: "Jemand entdeckt einen Gegenstand am erwarteten Ort", icon: "find", category: "action" },
    waisenkind: { label: "Ein Kind wird in einer unterstützenden Wohngruppe begleitet", icon: "orphan-care", category: "person" },
    widerrufsrecht: { label: "Ein Vertrag und ein Pfeil zum Widerruf", icon: "cancellation", category: "law" },
    zappen: { label: "Mit der Fernbedienung den Sender wechseln", icon: "channel-surf", category: "media" },
    zeitgeschehen: { label: "Nachrichten und aktuelle Ereignisse", icon: "current-events", category: "media" },
    zuckerwatte: { label: "Zuckerwatte auf einem Stiel", icon: "cotton-candy", category: "food" },
  };
  const meaningScenes: Array<[RegExp, Scene]> = [
    [/(doc-hai|gay-hai|lam-hai|anh-huong-tieu-cuc)/, { label: "Ein schädlicher Gegenstand wird gemieden", icon: "harmful", category: "health" }],
    [/(khong-quan-trong|khong-dang-ke|khong-y-nghia)/, { label: "Winziger Makel, wichtiges Ergebnis bleibt gut", icon: "insignificant", category: "concept" }],
    [/(thua-nhan|cong-nhan|that-ra-dung)/, { label: "Im Gespräch etwas ehrlich einräumen", icon: "admission", category: "action" }],
    [/(ghen-ti|ganh-ti)/, { label: "Jemand wünscht sich, was der andere besitzt", icon: "envy", category: "emotion" }],
    [/(dat-bien|bien-hieu|ky-hieu)/, { label: "Ein Wegweiser wird aufgestellt", icon: "signpost", category: "action" }],
    [/(bao-tri|sua-chua|duy-tri)/, { label: "Eine Fachkraft repariert ein Gebäude", icon: "maintenance", category: "action" }],
    [/(tiet-kiem-chi-phi|gia-re|chi-phi-thap)/, { label: "Beim Einkauf Geld sparen", icon: "economical", category: "finance" }],
    [/(phat-truc-tiep|phat-song)/, { label: "Eine Kamera sendet live an Zuschauer", icon: "broadcast", category: "technology" }],
    [/(tieng-noi|noi-chuyen-nho)/, { label: "Viele Menschen sprechen leise miteinander", icon: "murmur", category: "sound" }],
    [/(xem-nha|xem-can-ho)/, { label: "Interessenten sehen eine Wohnung an", icon: "viewing", category: "place" }],
    [/(thieu-hut-khong-gian-song|thieu-nha)/, { label: "Viele Wohnungssuchende, kaum freie Türen", icon: "housing-shortage", category: "place" }],
    [/(doi-pho|chong-lai|tu-ve)/, { label: "Ein Schutzschild hält eine Gefahr ab", icon: "defend", category: "action" }],
    [/(mat-di|tu-bo|that-thoat)/, { label: "Münzen gehen aus einem Geldbeutel verloren", icon: "loss", category: "action" }],
    [/(chi-tiet|cu-the|toan-dien)/, { label: "Ein Thema wird gründlich untersucht", icon: "comprehensive", category: "concept" }],
    [/(de-hu|nhanh-hong|de-thoi)/, { label: "Lebensmittel werden schlecht", icon: "perishable", category: "food" }],
    [/(cam-on|ghi-nhan|tran-trong|danh-gia-cao)/, { label: "Eine Person wird gelobt und ausgezeichnet", icon: "appreciation", category: "emotion" }],
    [/(quy-tac-chuyen-tien|thanh-toan-tu-dong|thuong-xuyen)/, { label: "Eine Bank überweist regelmäßig Geld", icon: "standing-order", category: "finance" }],
  ];
  const byMeaning = meaningScenes.find(([pattern]) => pattern.test(meaningKey))?.[1];
  const byExample = meaningScenes.find(([pattern]) => pattern.test(exampleKey))?.[1];
  const hit = byMeaning || exact[key] || exact[originalKey] || byExample;
  if (hit) return hit;
  const kind = pos.toLocaleLowerCase("de-DE");
  if (/verb|aktion|tätigkeit|động từ/.test(kind)) return { label: meaning || "Eine Handlung mit sichtbarem Ergebnis", icon: "action", category: "action" };
  if (/person|beruf|occupation/.test(kind)) return { label: meaning || "Eine Person in einer echten Situation", icon: "company-owner", category: "person" };
  if (/ort|place|stadt|land/.test(kind)) return { label: meaning || "Ein erkennbarer Ort", icon: "institution", category: "place" };
  if (/gefühl|emotion/.test(kind)) return { label: meaning || "Ein Gefühl zwischen Menschen", icon: "interaction", category: "emotion" };
  if (/finanz|geld|wirtschaft/.test(kind)) return { label: meaning || "Geld und eine Entscheidung", icon: "debit", category: "finance" };
  if (/gesund|medizin/.test(kind)) return { label: meaning || "Gesundheit und Hilfe", icon: "heart", category: "health" };
  if (/noun|substantiv|danh từ/.test(kind)) return { label: meaning || word, icon: "object", category: "object" };
  if (/adj|adverb|abstrakt|abstract|tính từ|trạng từ/.test(kind)) return { label: meaning || "Ein Vergleich zeigt den Unterschied", icon: "compare", category: "concept" };
  return { label: meaning || word, icon: "object", category: "object" };
}

type CharacterPose = "stand" | "work" | "gesture" | "admit" | "give" | "read" | "laugh" | "cheer";

function characterMarkup(x: number, y: number, scale: number, variant = 0, pose: CharacterPose = "stand"): string {
  const styles = [
    { skin: "#e8b28d", hair: "#26364d", jacket: "#315b83", shirt: "#f8fbfc", pants: "#34465a" },
    { skin: "#bd8063", hair: "#302b36", jacket: "#668c89", shirt: "#fffaf3", pants: "#4e6d77" },
    { skin: "#f0c5a4", hair: "#4a342e", jacket: "#766f9e", shirt: "#fffaf5", pants: "#485a70" },
    { skin: "#d69d7d", hair: "#1f2d40", jacket: "#4d8a78", shirt: "#f7fbfa", pants: "#485f55" },
  ];
  const style = styles[Math.abs(variant) % styles.length];
  const arms: Record<CharacterPose, string> = {
    stand: '<path d="M104 225Q54 270 82 382m114-157q49 44 20 158" fill="none" stroke="' + style.jacket + '" stroke-width="39" stroke-linecap="round"/><path d="M80 370v38m136-38v38" fill="none" stroke="' + style.skin + '" stroke-width="28" stroke-linecap="round"/>',
    work: '<path d="M104 225Q52 270 88 332l76 34m32-141q57 30 38 93l-74 25" fill="none" stroke="' + style.jacket + '" stroke-width="38" stroke-linecap="round" stroke-linejoin="round"/><path d="m155 364 52 8m-48 0 80-27" fill="none" stroke="' + style.skin + '" stroke-width="26" stroke-linecap="round"/>',
    gesture: '<path d="M104 225Q55 272 82 382m114-157q42-32 39-96" fill="none" stroke="' + style.jacket + '" stroke-width="39" stroke-linecap="round"/><path d="M80 370v38m155-250-12-34m13 31 25-23m-27 22 4-34" fill="none" stroke="' + style.skin + '" stroke-width="27" stroke-linecap="round"/>',
    admit: '<path d="M104 225Q55 270 82 382m114-157q40 29 5 76l-30 26" fill="none" stroke="' + style.jacket + '" stroke-width="39" stroke-linecap="round" stroke-linejoin="round"/><path d="M80 370v38m88-78 25-9" fill="none" stroke="' + style.skin + '" stroke-width="27" stroke-linecap="round"/>',
    give: '<path d="M104 225Q50 268 98 320l84 29m36-124q60 35 2 87l-91 23" fill="none" stroke="' + style.jacket + '" stroke-width="38" stroke-linecap="round" stroke-linejoin="round"/><path d="m175 347 42 13m-75 0 62 7" fill="none" stroke="' + style.skin + '" stroke-width="26" stroke-linecap="round"/>',
    read: '<path d="M104 225Q53 270 95 325l55 40m68-140q52 37 7 87l-52 32" fill="none" stroke="' + style.jacket + '" stroke-width="38" stroke-linecap="round" stroke-linejoin="round"/><path d="m142 356 30 11m23-25 24 12" fill="none" stroke="' + style.skin + '" stroke-width="26" stroke-linecap="round"/>',
    laugh: '<path d="M104 225Q53 270 82 382m114-157q55 24 8 70l-24-6" fill="none" stroke="' + style.jacket + '" stroke-width="39" stroke-linecap="round" stroke-linejoin="round"/><path d="M80 370v38m197-278-30 51" fill="none" stroke="' + style.skin + '" stroke-width="27" stroke-linecap="round"/>',
    cheer: '<path d="M104 225Q55 270 46 170m150 55q55-45 54-142" fill="none" stroke="' + style.jacket + '" stroke-width="39" stroke-linecap="round"/><path d="M46 170 24 130m24 40 28-37m174-50-22-35m25 33 30-30" fill="none" stroke="' + style.skin + '" stroke-width="27" stroke-linecap="round"/>',
  };
  const hairstyle = variant % 2 === 0
    ? '<path d="M87 119Q66 54 131 31q69-26 117 30l-4 62q-24-38-62-40-30 36-95 36z" fill="' + style.hair + '"/>'
    : '<path d="M85 121Q63 45 132 27q77-19 115 43l-1 110-28-6-7-73q-46 38-121 14l-5 65-22 6z" fill="' + style.hair + '"/>';
  const tie = variant % 2 === 0
    ? '<path d="m143 208 20 0 11 28-20 29-20-29z" fill="#d66b72"/><path d="m154 264 20 0 26 128-40 28-39-28 26-128z" fill="#d66b72"/>'
    : '<path d="m136 211 27 0 17 25-31 34-30-34z" fill="' + style.shirt + '"/>';
  return '<g transform="translate(' + x + ' ' + y + ') scale(' + scale + ')" filter="url(#soft-shadow)">' +
    '<ellipse cx="150" cy="510" rx="102" ry="18" fill="#243b45" opacity=".12"/>' +
    '<path d="M102 400 86 492q-2 20 18 20h32l22-103 15 103h39q20 0 18-20l-20-92z" fill="' + style.pants + '"/>' +
    '<path d="M95 495h44l-5 20H91q-23-3 4-20zm96 0h42q28 18-1 21h-47z" fill="#344457"/>' +
    '<path d="M101 193Q149 168 201 194l24 220q-73 34-150 0z" fill="' + style.jacket + '"/>' +
    '<path d="m132 190 31 19 31-18 18 102-50 66-51-66z" fill="' + style.shirt + '"/>' +
    tie +
    '<path d="M109 209 80 233 98 350m95-140 29 23-18 117" fill="none" stroke="' + style.jacket + '" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>' +
    arms[pose] +
    '<path d="M132 174v31q18 19 37 0v-33" fill="' + style.skin + '"/>' +
    '<circle cx="96" cy="105" r="16" fill="' + style.skin + '"/><circle cx="207" cy="105" r="16" fill="' + style.skin + '"/>' +
    '<ellipse cx="151" cy="99" rx="60" ry="73" fill="' + style.skin + '"/>' +
    hairstyle +
    '<path d="M124 110q9-9 18 0m29 0q9-9 18 0" fill="none" stroke="#394553" stroke-width="6" stroke-linecap="round"/>' +
    '<circle cx="134" cy="121" r="4" fill="#273747"/><circle cx="181" cy="121" r="4" fill="#273747"/>' +
    '<path d="M140 145q13 13 27 0" fill="none" stroke="#9d5d52" stroke-width="5" stroke-linecap="round"/>' +
    '<path d="M116 185 137 215l14-15 15 15 22-30" fill="none" stroke="' + style.shirt + '" stroke-width="7" stroke-linejoin="round"/>' +
    '</g>';
}

function mappedSceneMarkup(name: string, color: string): string {
  const line = 'fill="none" stroke="' + color + '" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"';
  switch (name) {
    case "apple": return '<path d="M500 365q-260-150-260 120 0 260 260 300 260-40 260-300 0-270-260-120z" fill="#e86d5c" stroke="#aa4b49" stroke-width="14"/><path d="M505 370q-35-175 95-250" fill="none" stroke="#6d503a" stroke-width="28" stroke-linecap="round"/><path d="M540 235q120-110 220-10-90 110-220 10z" fill="#78ae7c"/><path d="M345 520q35-95 110-110" fill="none" stroke="#f8b39a" stroke-width="18" stroke-linecap="round"/>';
    case "bird": return '<path d="M185 550q70-230 285-195 130 20 235-115-5 190-170 285l-55 200H330l45-170q-90 30-190-5z" fill="#73aeca" stroke="' + color + '" stroke-width="16"/><path d="m705 335 150 20-125 70" fill="#e5ad4d"/><circle cx="610" cy="395" r="17" fill="#263b45"/><path d="M305 735h475" stroke="#8a6648" stroke-width="20" stroke-linecap="round"/>';
    case "flower": return '<path d="M500 430v360m0-200q-180 0-180-155 155 0 180 135m0-50q0-170 170-170 0 155-170 170" fill="#73a96f" stroke="#4c845e" stroke-width="16"/><circle cx="500" cy="335" r="58" fill="#eab951"/><ellipse cx="500" cy="232" rx="48" ry="80" fill="#f3a2a0"/><ellipse cx="500" cy="438" rx="48" ry="80" fill="#f3a2a0"/><ellipse cx="397" cy="335" rx="80" ry="48" fill="#f3a2a0"/><ellipse cx="603" cy="335" rx="80" ry="48" fill="#f3a2a0"/>';
    case "tree": return '<path d="M460 550h80v260h-80z" fill="#8b6545"/><circle cx="500" cy="330" r="180" fill="#74b77a"/><circle cx="355" cy="425" r="120" fill="#82c183"/><circle cx="645" cy="425" r="120" fill="#66aa70"/><circle cx="420" cy="235" r="95" fill="#8dca86"/><circle cx="590" cy="230" r="100" fill="#79bb78"/><path d="M285 810h430" stroke="#9a7856" stroke-width="18" stroke-linecap="round"/>';
    case "water": return '<path d="M500 165S300 410 300 570a200 200 0 0 0 400 0c0-160-200-405-200-405z" fill="#80c7df" stroke="' + color + '" stroke-width="16"/><path d="M390 600q70-60 140 0t140 0m-250 70q65-48 130 0" fill="none" stroke="#fff" stroke-width="20" stroke-linecap="round"/>';
    case "horse": return '<path d="M245 600q0-180 180-180h215l80 90-45 95v190H565l-30-155H390l-38 155h-98l30-195z" fill="#a87855" stroke="' + color + '" stroke-width="16" stroke-linejoin="round"/><path d="m600 425 40-125 90 35 20 175" fill="#a87855" stroke="' + color + '" stroke-width="16" stroke-linejoin="round"/><path d="M288 475q-120-30-60 210m140-270q30-120 125-130" fill="none" stroke="#6f4938" stroke-width="24" stroke-linecap="round"/><circle cx="690" cy="387" r="13" fill="#263b45"/><path d="M300 790v45m300-45v45" stroke="#574b48" stroke-width="22" stroke-linecap="round"/>';
    case "fish": return '<path d="M190 500q160-210 420 0-260 210-420 0zm420 0 180-145v290z" fill="#72bdd2" stroke="' + color + '" stroke-width="16" stroke-linejoin="round"/><circle cx="325" cy="470" r="16" fill="#263b45"/><path d="M415 390q90 110 0 220" fill="none" stroke="#fff" stroke-width="16"/><path d="M135 390q-60 60 0 120m0 60q-60 60 0 120" fill="none" stroke="#80c7df" stroke-width="16" stroke-linecap="round"/>';
    case "elephant": return '<path d="M235 390q15-160 220-160h185q150 0 170 190v210h-95V480q0-75-65-75H420v250H315V510q-85-20-80-120z" fill="#8297a8" stroke="' + color + '" stroke-width="18" stroke-linejoin="round"/><path d="M790 365q140 25 105 170-24 100-95 80" fill="none" stroke="#8297a8" stroke-width="54" stroke-linecap="round"/><circle cx="710" cy="344" r="18" fill="#263b45"/><path d="M343 675v105m230-105v105" stroke="#617787" stroke-width="34" stroke-linecap="round"/><path d="M310 375q-100 15-65 120" fill="#9baaba"/>';
    case "lion": return '<circle cx="500" cy="475" r="270" fill="#c8833d" stroke="' + color + '" stroke-width="18"/><circle cx="500" cy="470" r="170" fill="#f0c27e"/><circle cx="435" cy="445" r="15" fill="#46342c"/><circle cx="565" cy="445" r="15" fill="#46342c"/><path d="M460 520q40 35 80 0m-40-35v35" fill="none" stroke="#73503c" stroke-width="16" stroke-linecap="round"/><path d="M410 350q90-70 180 0m-155 230q65 80 130 0" fill="none" stroke="#b66c36" stroke-width="20" stroke-linecap="round"/>';
    case "tiger": return '<path d="M265 360q80-160 235-160t235 160l-35 310H300z" fill="#ef9b49" stroke="' + color + '" stroke-width="18"/><circle cx="390" cy="430" r="16" fill="#263b45"/><circle cx="610" cy="430" r="16" fill="#263b45"/><path d="M440 520q60 45 120 0m-60-35v35" fill="none" stroke="#553c32" stroke-width="16" stroke-linecap="round"/><path d="m330 300 80 95-95 20m355-115-80 95 95 20m-335 215 105-65m300 65-105-65" fill="none" stroke="#543b32" stroke-width="32" stroke-linecap="round"/>';
    case "bee": return '<ellipse cx="500" cy="500" rx="205" ry="145" fill="#f1c84f" stroke="' + color + '" stroke-width="16"/><path d="M420 360v280m110-280v280m110-260v240" stroke="#374352" stroke-width="32"/><ellipse cx="410" cy="310" rx="94" ry="145" transform="rotate(-35 410 310)" fill="#d8eef0" fill-opacity=".8" stroke="#91bac2" stroke-width="12"/><ellipse cx="585" cy="310" rx="94" ry="145" transform="rotate(35 585 310)" fill="#d8eef0" fill-opacity=".8" stroke="#91bac2" stroke-width="12"/><circle cx="700" cy="485" r="18" fill="#263b45"/><path d="M310 455h-115m117 80H190" stroke="#374352" stroke-width="18" stroke-linecap="round"/>';
    case "ant": return '<ellipse cx="350" cy="535" rx="105" ry="90" fill="#ad624a"/><ellipse cx="520" cy="535" rx="75" ry="65" fill="#ba7154"/><circle cx="675" cy="535" r="82" fill="#ad624a"/><path d="M420 500 320 370 225 340m215 155-60-160m175 190 65-170m-110 260-100 105m210-110 120 90" fill="none" stroke="#684438" stroke-width="24" stroke-linecap="round"/><path d="M640 450q-30-140 75-190m-35 190q0-125 110-145" fill="none" stroke="#684438" stroke-width="16" stroke-linecap="round"/><path d="M250 250 410 150l150 85-30 95-250 0z" fill="#83b578"/>';
    case "key": return '<circle cx="345" cy="440" r="155" fill="#f0c457" stroke="#bb8b32" stroke-width="24"/><circle cx="345" cy="440" r="65" fill="#f3f7f5"/><path d="M480 440h360v90H710v100h-95V530h-135z" fill="#f0c457" stroke="#bb8b32" stroke-width="20" stroke-linejoin="round"/><path d="M820 440v80" stroke="#bb8b32" stroke-width="18"/>';
    case "table": return '<rect x="220" y="315" width="560" height="115" rx="30" fill="#bd8d63" stroke="' + color + '" stroke-width="16"/><path d="M280 430v330m440-330v330" stroke="#916a4c" stroke-width="44" stroke-linecap="round"/><path d="M320 350h360" stroke="#e4bd92" stroke-width="18" stroke-linecap="round"/>';
    case "chair": return '<path d="M300 210h400v310H300z" fill="#75a2b3" stroke="' + color + '" stroke-width="18"/><rect x="260" y="500" width="480" height="120" rx="28" fill="#668d9e" stroke="' + color + '" stroke-width="18"/><path d="M315 620v165m370-165v165" stroke="#745942" stroke-width="30" stroke-linecap="round"/>';
    case "window": return '<rect x="190" y="190" width="620" height="560" rx="26" fill="#d9f0f4" stroke="' + color + '" stroke-width="26"/><path d="M500 205v530m-295-270h590" stroke="#fff" stroke-width="28"/><path d="M240 680 420 500l110 115 90-100 150 165" fill="#9ac8ab"/>';
    case "door": return '<path d="M290 180h420v600H290z" fill="#c99062" stroke="' + color + '" stroke-width="22"/><path d="M345 230h310v500H345z" fill="#d8a577"/><circle cx="610" cy="500" r="19" fill="#f3d37a"/><path d="M375 270h180v140H375z" fill="#dfeef0" opacity=".65"/>';
    case "sun": return '<circle cx="500" cy="470" r="185" fill="#f7ca62"/><path d="M500 120v100m0 500v100M150 470h100m500 0h100M250 220l75 75m350 350 75 75m0-500-75 75m-350 350-75 75" stroke="#e9ae49" stroke-width="28" stroke-linecap="round"/><path d="M0 800q220-130 440 0t560 0v200H0z" fill="#9acb91"/>';
    case "moon": return '<path d="M640 170q-290 75-240 350 38 206 260 245-80 110-248 70-260-63-245-330 18-260 278-335 110-32 195 0z" fill="#f0cd71" stroke="' + color + '" stroke-width="14"/><circle cx="760" cy="260" r="22" fill="#fff0c5"/><circle cx="810" cy="410" r="14" fill="#fff0c5"/><path d="M170 790h660" stroke="#708b92" stroke-width="16" stroke-linecap="round"/>';
    case "star": return '<path d="m500 120 105 245 270 22-206 174 65 263-234-142-234 142 65-263-206-174 270-22z" fill="#f3cd63" stroke="' + color + '" stroke-width="18" stroke-linejoin="round"/>';
    case "homework": return '<rect x="310" y="180" width="400" height="560" rx="30" fill="#fff" stroke="' + color + '" stroke-width="18"/><path d="M390 300h240M390 380h180M390 460h210" stroke="#9cb8c0" stroke-width="18" stroke-linecap="round"/><path d="m390 590 65 65 155-165" fill="none" stroke="#59a97a" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"/><path d="m665 670 130-260 48 24-130 260z" fill="#e6a84d"/>';
    case "book": return '<path d="M155 250q170-95 345 0v500q-175-95-345 0zM500 250q175-95 345 0v500q-175-95-345 0z" fill="#fff" stroke="' + color + '" stroke-width="18" stroke-linejoin="round"/><path d="M235 355h190m-190 80h190m-190 80h170m-95-265 190 100m95 5h185m-185 80h185" stroke="#a2bbc2" stroke-width="17" stroke-linecap="round"/>';
    case "debit": return '<rect x="180" y="250" width="470" height="320" rx="32" fill="#385878"/><rect x="210" y="290" width="410" height="230" rx="20" fill="#e2f0f2"/><rect x="240" y="365" width="125" height="72" rx="16" fill="#e9c264"/><path d="M255 478h150m100-15h95" stroke="#8daeb7" stroke-width="18" stroke-linecap="round"/><path d="M730 245v310m-95-95 95 95 95-95" fill="none" stroke="#d97768" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"/><circle cx="750" cy="680" r="76" fill="#f3cb62"/><text x="750" y="702" text-anchor="middle" font-family="Arial,sans-serif" font-size="52" font-weight="700" fill="#8f671d">€</text>';
    case "nightmare": return '<path d="M165 625q335-180 670 0v150H165z" fill="#8e9cb3"/><ellipse cx="500" cy="620" rx="195" ry="75" fill="#f1cfb3"/><path d="M390 610q100-95 205 0l-20 75H410z" fill="#354c67"/><path d="M180 300h380q32 0 32 32v110q0 32-32 32H370l-80 60v-60H180q-32 0-32-32V332q0-32 32-32z" fill="#fff" stroke="' + color + '" stroke-width="14"/><path d="m280 370 42-35 42 35-42 35zm120 0 42-35 42 35-42 35" fill="#9b83bf"/><path d="M760 190q-110 30-90 130 22 96 130 108-41 57-123 30-125-45-93-165 30-111 176-103z" fill="#eccc73"/>';
    case "comprehensive": return '<rect x="160" y="195" width="510" height="580" rx="28" fill="#fff" stroke="' + color + '" stroke-width="16"/><path d="M245 285h330m-330 85h250m-250 85h320m-320 85h190m-190 85h295" stroke="#9cb6bf" stroke-width="18" stroke-linecap="round"/><circle cx="700" cy="640" r="130" fill="#d8eff5" fill-opacity=".9" stroke="#4e8497" stroke-width="18"/><path d="m790 735 120 120" stroke="#4e8497" stroke-width="48" stroke-linecap="round"/>';
    case "obstacle": return '<path d="M140 710h720" stroke="#89a6ad" stroke-width="24" stroke-linecap="round"/><path d="M180 660q210-5 300-260 80-225 340-220" fill="none" stroke="#91c6ab" stroke-width="28" stroke-dasharray="18 20" stroke-linecap="round"/><rect x="440" y="410" width="150" height="160" rx="18" fill="#e6a26c" stroke="' + color + '" stroke-width="15"/><circle cx="235" cy="590" r="52" fill="#efc5a4"/><path d="M175 700q4-115 60-115t60 115z" fill="#557d9b"/><path d="M740 270h100m-50-50v100" stroke="#4d9d79" stroke-width="20" stroke-linecap="round"/>';
    case "ambient-noise": return '<circle cx="430" cy="480" r="112" fill="#f0c5a3"/><path d="M280 770q8-245 150-245t150 245z" fill="#5c7f9b"/><path d="M365 445q65-45 130 0m-220-90q-80 90 0 180m320-180q80 90 0 180m-385-245q-150 150 0 300m450-300q150 150 0 300" fill="none" stroke="#d8796a" stroke-width="18" stroke-linecap="round"/><path d="M730 300h150m-150 60h115" stroke="#82a4ad" stroke-width="14" stroke-linecap="round"/>';
    case "receive": return '<path d="M250 300h500v430H250z" fill="#d5e8ed" stroke="' + color + '" stroke-width="16"/><path d="M250 300 500 515l250-215M250 730l185-190m315 190L565 540" fill="#eff7f7" stroke="' + color + '" stroke-width="14" stroke-linejoin="round"/><path d="M500 150v220m-70-65 70 70 70-70" fill="none" stroke="#4b9d79" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>';
    case "page-turn": return characterMarkup(125, 230, .92, 1, "read") + '<path d="M440 620q150-80 300 0v160q-150-80-300 0zm0 0q-145-80-290 0v160q145-80 290 0z" fill="#fff" stroke="' + color + '" stroke-width="16" stroke-linejoin="round"/><path d="M240 680h145m-145 42h125m105-42h140m-140 42h120" stroke="#9cb6bf" stroke-width="12" stroke-linecap="round"/><path d="M410 620q-35-65 25-100 66-37 86 30" fill="none" stroke="#e2b75b" stroke-width="16" stroke-linecap="round"/>';
    case "railing": return '<path d="M160 770h670M205 740V330m185 410V330m185 410V330m185 410V330M160 330h670" fill="none" stroke="#748f9b" stroke-width="25" stroke-linecap="round"/><path d="M205 330 380 250h180l195 80" fill="none" stroke="#d6e4e6" stroke-width="18" stroke-linecap="round"/>';
    case "standing-order": return '<rect x="165" y="230" width="340" height="445" rx="28" fill="#fff" stroke="' + color + '" stroke-width="16"/><path d="M165 335h340" stroke="#e6a45d" stroke-width="20"/><path d="M230 200v80m210-80v80" stroke="#6d8792" stroke-width="20" stroke-linecap="round"/><path d="M235 405h65m95 0h65M235 475h65m95 0h65M235 545h65" stroke="#b2c7cd" stroke-width="20" stroke-linecap="round"/><circle cx="690" cy="470" r="120" fill="#dcefe5"/><path d="M635 465q55-105 120-15m-120 15 55-5m55 5q-55 105-120 15m120-15-55 5" fill="none" stroke="#4b9b78" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/><text x="690" y="500" text-anchor="middle" font-family="Arial,sans-serif" font-size="58" font-weight="700" fill="#407c67">€</text>';
    case "glacier": return '<path d="M150 760 390 300l100 170 125-290 235 580z" fill="#d9e9ed" stroke="' + color + '" stroke-width="18" stroke-linejoin="round"/><path d="m285 500 105-200 64 112 33-48-33 165-85 35zm302-145 28-175 65 159 76 203-102-68-30 84-57-83z" fill="#fff"/><path d="M250 690q130-95 250 0t250 0" fill="none" stroke="#76bbd1" stroke-width="26" stroke-linecap="round"/>';
    case "ocean": return '<path d="M0 540q125-120 250 0t250 0q125-120 250 0t250 0v300H0z" fill="#72bdd4"/><path d="M0 640q125-120 250 0t250 0q125-120 250 0t250 0" fill="none" stroke="#d9f1f4" stroke-width="30"/><path d="m470 485 70-200 80 200z" fill="#fff" stroke="' + color + '" stroke-width="14"/><path d="M540 260v250m-70 0h205" stroke="#775f4d" stroke-width="14"/><path d="M500 525h150l-35 55H475z" fill="#ab7957"/>';
    case "triangles": return '<path d="M150 760 370 300l220 460z" fill="#90cbb2" stroke="' + color + '" stroke-width="16" stroke-linejoin="round"/><path d="m470 760 180-360 180 360z" fill="#f3c968" stroke="' + color + '" stroke-width="16" stroke-linejoin="round"/><path d="m580 340 110-220 110 220z" fill="#e79785" stroke="' + color + '" stroke-width="16" stroke-linejoin="round"/>';
    case "stability": return '<path d="M210 720V430h190v290m100 0V300h190v420m100 0V500h100v220" fill="#fff" stroke="' + color + '" stroke-width="18"/><path d="M180 750h650" stroke="#78959e" stroke-width="22" stroke-linecap="round"/><path d="m295 400 105-105 105 105m85-130 95-95 95 95" fill="none" stroke="#7ab79b" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>';
    case "balance": return '<path d="M500 230v500M300 365h400M500 230l-55 85h110z" fill="#d8e7e9" stroke="' + color + '" stroke-width="18" stroke-linejoin="round"/><path d="m300 365-115 220h230zm400 0L585 585h230z" fill="#f3d077" stroke="#758f98" stroke-width="13" stroke-linejoin="round"/><path d="M185 585q115 70 230 0m170 0q115 70 230 0M350 745h300" fill="none" stroke="#758f98" stroke-width="18" stroke-linecap="round"/><circle cx="300" cy="520" r="45" fill="#6587a0"/><path d="m700 465 16 34 38 6-27 26 7 38-34-18-34 18 7-38-27-26 38-6z" fill="#83b89a"/>';
    case "final": return '<rect x="190" y="170" width="470" height="620" rx="28" fill="#fff" stroke="' + color + '" stroke-width="18"/><path d="M275 280h300m-300 75h250m-250 75h290" stroke="#a6bdc4" stroke-width="18" stroke-linecap="round"/><path d="M755 410v220m-78-78 78 80 78-80" fill="none" stroke="#d87868" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/><circle cx="425" cy="620" r="90" fill="#d9eee1"/><path d="m375 620 36 36 70-86" fill="none" stroke="#4a9a70" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>';
    case "tropical": return '<circle cx="500" cy="510" r="230" fill="#f1d28d"/><path d="M500 730V300m0 100q-240 0-240-235 230 0 240 205m0 30q0-240 240-240 0 230-240 240" fill="#78a97b" stroke="' + color + '" stroke-width="18"/><path d="M150 790h700M165 760l95-290 75 250m500 40-90-290-80 250" stroke="#8b6a48" stroke-width="22" stroke-linecap="round"/>';
    case "profit": return '<rect x="170" y="480" width="660" height="280" rx="32" fill="#fff" stroke="' + color + '" stroke-width="18"/><path d="M260 680V590h110v90m80 0V530h110v150m80 0V435h110v245" fill="#86c5a4"/><path d="M245 420 400 330l135 40 190-180m-80 0h80v80" fill="none" stroke="#4a9d76" stroke-width="25" stroke-linecap="round" stroke-linejoin="round"/><circle cx="260" cy="315" r="60" fill="#f4cf65"/><text x="260" y="337" text-anchor="middle" font-family="Arial,sans-serif" font-size="54" font-weight="700" fill="#8c681c">€</text>';
    case "institution": return '<path d="M130 330 500 135l370 195z" fill="#e9d8b8" stroke="' + color + '" stroke-width="18"/><path d="M180 355h640v70H180zM210 440v275m140-275v275m140-275v275m140-275v275m140-275v275M160 720h680v70H160z" fill="#fff" stroke="' + color + '" stroke-width="16"/><path d="M455 625v-95a45 45 0 0 1 90 0v95" fill="#c7dfe5"/>';
    case "interaction": return characterMarkup(135, 235, .86, 1, "give") + characterMarkup(595, 235, .86, 0, "gesture") + '<path d="M415 470q90-80 170 0" fill="none" stroke="#e2b75b" stroke-width="18" stroke-linecap="round"/><circle cx="500" cy="465" r="45" fill="#f3ce68"/>';
    case "delivery-delay": return '<rect x="155" y="420" width="390" height="320" rx="24" fill="#d7b185" stroke="' + color + '" stroke-width="18"/><path d="M155 500h390m-195-80v320m-180-240 180 120 180-120" fill="none" stroke="#9c704f" stroke-width="15"/><circle cx="700" cy="390" r="150" fill="#fff" stroke="#688b98" stroke-width="18"/><path d="M700 290v112l80 50" fill="none" stroke="#d48560" stroke-width="22" stroke-linecap="round"/><path d="M645 650h150" stroke="#6e8e99" stroke-width="18" stroke-linecap="round"/>';
    case "surface": return '<path d="M150 520h700v240H150z" fill="#a97b5c" stroke="' + color + '" stroke-width="16"/><path d="M150 490q170-110 350 0t350 0v55H150z" fill="#d7a77a"/><circle cx="625" cy="400" r="150" fill="#e4f1f2" fill-opacity=".8" stroke="#527e90" stroke-width="18"/><path d="m735 510 120 110" stroke="#527e90" stroke-width="46" stroke-linecap="round"/><path d="M250 615h500" stroke="#8e6248" stroke-width="16" stroke-dasharray="25 18"/>';
    case "range": return '<path d="M500 450 330 790h340z" fill="#dae8e9" stroke="' + color + '" stroke-width="18" stroke-linejoin="round"/><path d="M500 450V240m0 0-65 100m65-100 65 100" fill="none" stroke="#678a98" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/><path d="M320 360q180-180 360 0m-450-70q270-270 540 0m-595-80q325-325 650 0" fill="none" stroke="#7eb9a0" stroke-width="18" stroke-linecap="round"/><circle cx="500" cy="470" r="36" fill="#e3aa4f"/>';
    case "correct": return '<rect x="200" y="170" width="600" height="640" rx="34" fill="#fff" stroke="' + color + '" stroke-width="17"/><path d="M300 295h350m-350 92h255" stroke="#aabfc5" stroke-width="20" stroke-linecap="round"/><circle cx="500" cy="620" r="125" fill="#d9efe1"/><path d="m425 620 58 58 120-145" fill="none" stroke="#4a9a70" stroke-width="32" stroke-linecap="round" stroke-linejoin="round"/>';
    case "slide": return '<path d="M180 300h400l195 380H500L385 465H180z" fill="#e9ae59" stroke="' + color + '" stroke-width="18" stroke-linejoin="round"/><path d="M175 300h220v165H175z" fill="#74b9cd" stroke="' + color + '" stroke-width="16"/><circle cx="285" cy="585" r="42" fill="#efc5a4"/><path d="M260 625 355 682m-40-33-20 70m70-39 58 45" fill="none" stroke="#547b99" stroke-width="32" stroke-linecap="round"/><path d="M740 700h130" stroke="#798f72" stroke-width="26" stroke-linecap="round"/>';
    case "performer": return '<path d="M120 730h760V790H120z" fill="#8c6b52"/><circle cx="500" cy="330" r="80" fill="#efc5a4"/><path d="M370 730q10-310 130-310t130 310z" fill="#775a95"/><path d="m440 435 60 110 60-110" fill="#fff"/><path d="m500 170 30 70 75 10-55 51 14 73-64-35-65 35 13-73-54-51 74-10z" fill="#f2c96a"/><path d="M180 255q100-110 200 0m240 0q100-110 200 0" fill="none" stroke="#d5a755" stroke-width="16" stroke-linecap="round"/>';
    case "settled": return '<path d="M170 410 500 170l330 240v370H170z" fill="#fff" stroke="' + color + '" stroke-width="18"/><path d="M435 780V540h130v240M250 465h90v90h-90zm410 0h90v90h-90z" fill="#bfe0d3" stroke="#678c83" stroke-width="12"/><path d="M100 825h800" stroke="#a8c892" stroke-width="25" stroke-linecap="round"/><circle cx="735" cy="280" r="48" fill="#f1ca69"/>';
    case "telenovela": return '<rect x="145" y="200" width="710" height="520" rx="34" fill="#263b54" stroke="' + color + '" stroke-width="18"/><rect x="180" y="235" width="640" height="440" rx="20" fill="#d7eaf0"/><circle cx="395" cy="390" r="72" fill="#efc5a4"/><circle cx="610" cy="390" r="72" fill="#d49b79"/><path d="M285 650q8-185 110-185t110 185m0 0q8-185 105-185t105 185" fill="#637f9a"/><path d="M435 405q35 25 70 0m45 0q35-25 70 0" fill="none" stroke="#9e564e" stroke-width="14" stroke-linecap="round"/><path d="M205 700h590" stroke="#e6ae53" stroke-width="12"/>';
    case "typing": return characterMarkup(165, 185, .83, 0, "work") + '<path d="M180 650h620l-45 90H225z" fill="#40566c" stroke="' + color + '" stroke-width="13"/><path d="M260 665h465m-420 26h380" stroke="#dce7e9" stroke-width="12" stroke-dasharray="18 12"/>';
    case "complicated": return '<path d="M190 735V250h620v485H190zm120-365h380v245H310zm95 65v115h190V435H405z" fill="none" stroke="#75a99b" stroke-width="24" stroke-linejoin="round"/><path d="M120 790h760" stroke="#829ca5" stroke-width="18" stroke-linecap="round"/><circle cx="190" cy="735" r="36" fill="#e8aa5c"/><circle cx="810" cy="250" r="36" fill="#69aa80"/><path d="M190 735V250h120v120h380v-120h120v485H405V500h190v-65" fill="none" stroke="#d88170" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>';
    case "carefree": return characterMarkup(360, 250, .96, 2, "cheer") + '<circle cx="230" cy="240" r="64" fill="#f2cb69"/><path d="M230 304v175m0-95-75-75m75 75 78-75" fill="none" stroke="#758e9d" stroke-width="12"/><path d="M110 780h780" stroke="#99c68e" stroke-width="24" stroke-linecap="round"/>';
    case "meeting": return characterMarkup(155, 290, .78, 1, "gesture") + characterMarkup(650, 290, .78, 0, "stand") + '<rect x="330" y="155" width="340" height="300" rx="28" fill="#fff" stroke="' + color + '" stroke-width="16"/><path d="M330 235h340M400 130v65m200-65v65" stroke="#db9860" stroke-width="18" stroke-linecap="round"/><circle cx="430" cy="305" r="24" fill="#70b393"/><circle cx="515" cy="305" r="24" fill="#70b393"/><circle cx="600" cy="375" r="24" fill="#f0c663"/>';
    case "find": return '<rect x="190" y="420" width="620" height="270" rx="24" fill="#c99062" stroke="' + color + '" stroke-width="16"/><path d="M190 500h620m-310-80v270" stroke="#966c50" stroke-width="14"/><rect x="410" y="540" width="180" height="95" rx="22" fill="#f0c457"/><circle cx="500" cy="587" r="26" fill="#fff7d7"/><circle cx="300" cy="250" r="65" fill="#efc5a4"/><path d="M205 420q8-180 95-180t95 180z" fill="#567d9a"/><path d="m350 350 96 95" stroke="#efc5a4" stroke-width="27" stroke-linecap="round"/>';
    case "orphan-care": return characterMarkup(145, 260, .78, 1, "read") + characterMarkup(565, 235, .84, 2, "gesture") + '<path d="M400 380q95-100 190 0-95 115-190 0z" fill="#f1b7a7"/><path d="m495 430-53-51m53 51 53-51" stroke="#fff" stroke-width="12" stroke-linecap="round"/><rect x="120" y="745" width="760" height="55" rx="18" fill="#b8d9c9"/>';
    case "cancellation": return '<rect x="190" y="170" width="430" height="610" rx="30" fill="#fff" stroke="' + color + '" stroke-width="17"/><path d="M270 285h270m-270 80h220m-220 80h250" stroke="#a8bdc4" stroke-width="18" stroke-linecap="round"/><circle cx="735" cy="540" r="125" fill="#e8f1f1"/><path d="M800 500q-45-100-150-35-85 54-20 150" fill="none" stroke="#d77c69" stroke-width="24" stroke-linecap="round"/><path d="m640 600-10 75 78-15" fill="none" stroke="#d77c69" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/><path d="m690 545 30 30 62-75" fill="none" stroke="#4e9f78" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>';
    case "channel-surf": return '<rect x="160" y="210" width="600" height="430" rx="28" fill="#263b54" stroke="' + color + '" stroke-width="18"/><rect x="195" y="245" width="530" height="360" rx="16" fill="#b9dce4"/><path d="M225 520q100-160 200 0t200-25" fill="none" stroke="#6caa83" stroke-width="18"/><path d="M820 470v250m-75-72 75 75 75-75" fill="none" stroke="#d89653" stroke-width="23" stroke-linecap="round" stroke-linejoin="round"/><rect x="770" y="380" width="100" height="250" rx="42" fill="#4d5d72"/><circle cx="820" cy="425" r="12" fill="#f2cd69"/>';
    case "current-events": return '<rect x="160" y="200" width="680" height="530" rx="24" fill="#fff" stroke="' + color + '" stroke-width="16"/><rect x="200" y="245" width="280" height="210" rx="16" fill="#d3e9ed"/><path d="M525 280h245m-245 60h190m-190 60h225M205 500h560m-560 55h300m-300 55h410" stroke="#9cb6bf" stroke-width="17" stroke-linecap="round"/><circle cx="760" cy="170" r="56" fill="#78b8a0"/><path d="M760 115v110m-55-55h110" stroke="#fff" stroke-width="14" stroke-linecap="round"/>';
    case "cotton-candy": return '<path d="m490 440 60 360" stroke="#a77c53" stroke-width="24" stroke-linecap="round"/><path d="M500 175q-100-70-155 25-90 5-70 105-70 65-5 130 0 100 100 75 80 80 160 15 95 45 140-45 100 5 80-95 80-90-20-140-75-165-60-95-155-45z" fill="#f4b8d2" stroke="' + color + '" stroke-width="15"/><path d="M385 300q100-80 200 0m-190 100q95-70 180 0" fill="none" stroke="#fff" stroke-width="15" stroke-linecap="round"/>';
    case "harmful": return '<path d="M250 300h500l-55 430H305z" fill="#f4d073" stroke="' + color + '" stroke-width="18"/><path d="M350 300q0-130 150-130t150 130" fill="none" stroke="' + color + '" stroke-width="20"/><path d="m500 405 105 190H395z" fill="#fff2cf" stroke="#bd8c36" stroke-width="14" stroke-linejoin="round"/><path d="M500 455v65m0 34v4" stroke="#aa6654" stroke-width="22" stroke-linecap="round"/><path d="M190 780h620" stroke="#91b58d" stroke-width="20" stroke-linecap="round"/>';
    case "appreciation": return '<rect x="190" y="665" width="620" height="55" rx="18" fill="#99765c"/><circle cx="730" cy="260" r="145" fill="#ffdf8c" stroke="#d19a36" stroke-width="14"/><path d="m730 170 36 70 77 11-56 54 14 78-71-37-70 37 14-78-56-54 77-11z" fill="#fff"/>' + characterMarkup(165, 240, .78, 1, "give") + characterMarkup(615, 250, .78, 0, "gesture") + '<path d="M450 475h125v130H450z" fill="#f2ca69" stroke="#b5822b" stroke-width="12"/><path d="M475 490h75" stroke="#fff9e7" stroke-width="12"/>';
    case "action": return '<path d="M210 715h590" stroke="#8aa3a8" stroke-width="19" stroke-linecap="round"/>' + characterMarkup(325, 245, .9, 1, "gesture") + '<path d="M710 300v190m-62-62 62 65 62-65" fill="none" stroke="#4d9b77" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>';
    case "object": return '<rect x="260" y="350" width="480" height="350" rx="38" fill="#dcebee" stroke="' + color + '" stroke-width="18"/><path d="M330 420h340m-340 80h255m-255 80h300" stroke="#89aab3" stroke-width="20" stroke-linecap="round"/><circle cx="500" cy="250" r="75" fill="#f2ce71"/><path d="M500 325v25" stroke="#738d96" stroke-width="18" stroke-linecap="round"/>';
    case "butterfly": return '<path d="M500 440v290" stroke="#4a4653" stroke-width="22" stroke-linecap="round"/><path d="M470 480q-210-250-260-90-50 155 255 165m60-75q210-250 260-90 50 155-255 165m-60 45q-160 60-105 180 90 80 135-120m55-60q160 60 105 180-90 80-135-120" fill="#9a83c6" stroke="' + color + '" stroke-width="16" stroke-linejoin="round"/><circle cx="480" cy="365" r="18" fill="#4a4653"/><path d="M490 370q-70-115-105-80m125 80q70-115 105-80" fill="none" stroke="#4a4653" stroke-width="12"/>';
    case "dog": return '<path d="M260 365q110-150 280-80 110-110 210 5l-20 190q-20 120-160 140H370q-100-30-110-145z" fill="#c58f62" stroke="' + color + '" stroke-width="16"/><path d="M275 375q-140-70-100 115 25 70 100 10m350-200q85-110 135 5" fill="#a97751" stroke="' + color + '" stroke-width="15"/><circle cx="660" cy="415" r="15" fill="#283a47"/><path d="M500 550q70 70 140 0" fill="none" stroke="#735342" stroke-width="16" stroke-linecap="round"/><path d="M380 620v140m250-140v140" stroke="#a97751" stroke-width="34" stroke-linecap="round"/>';
    case "cat": return '<path d="m290 380 10-180 145 105q70-35 140 0l145-105 10 180q30 245-225 260-255-15-225-260z" fill="#e4b68d" stroke="' + color + '" stroke-width="17" stroke-linejoin="round"/><circle cx="425" cy="435" r="15" fill="#283a47"/><circle cx="575" cy="435" r="15" fill="#283a47"/><path d="M468 505q32 28 64 0m-32-15-20 35h40z" fill="#d98080"/><path d="M360 510 180 480m180 60-175 25m455-55 180-30m-180 60 175 25" stroke="#fff" stroke-width="10" stroke-linecap="round"/>';
    case "place": return '<path d="M150 720h700M220 690V430l140-100 140 100v260m0-180h245v180m-185-135h80v95h-80z" fill="#e8f1ef" stroke="' + color + '" stroke-width="18" stroke-linejoin="round"/><circle cx="710" cy="260" r="58" fill="#f1ca69"/><path d="M170 775h660" stroke="#91bf8c" stroke-width="24" stroke-linecap="round"/>';
    case "emotion": return '<circle cx="330" cy="420" r="125" fill="#efc5a4"/><circle cx="670" cy="420" r="125" fill="#e5b99a"/><path d="M250 425q80-55 160 0m-120 40q40 45 80 0m220-40q80-55 160 0m-120 40q40 45 80 0" fill="none" stroke="#815d52" stroke-width="16" stroke-linecap="round"/><path d="M180 760q10-180 150-180t150 180m40 0q10-180 150-180t150 180" fill="#63869f"/><path d="M470 250q30-55 60 0" fill="none" stroke="#e9ac55" stroke-width="16" stroke-linecap="round"/>';
    case "education": return '<rect x="160" y="230" width="430" height="470" rx="24" fill="#fff" stroke="' + color + '" stroke-width="16"/><path d="M230 320h290m-290 75h200m-200 75h250" stroke="#9cb6bf" stroke-width="18" stroke-linecap="round"/><path d="m250 590 60 60 145-155" fill="none" stroke="#4f9e75" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/><path d="M700 280v420m-80-90 80 80 80-80" fill="none" stroke="#d9a24d" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>';
    case "media": return '<rect x="175" y="220" width="650" height="470" rx="30" fill="#293e57" stroke="' + color + '" stroke-width="18"/><rect x="210" y="255" width="580" height="400" rx="18" fill="#c5e2e7"/><circle cx="420" cy="405" r="72" fill="#efc5a4"/><circle cx="590" cy="405" r="72" fill="#d49b79"/><path d="M300 630q6-150 120-150t120 150m-20 0q6-150 110-150t110 150" fill="#66829c"/>';
    default: return '<rect x="260" y="240" width="480" height="470" rx="70" fill="#fff" stroke="' + color + '" stroke-width="14"/><circle cx="500" cy="420" r="105" fill="#ffd976"/><path d="M365 610h270m-215 48h160" ' + line + '/>';
  }
}

function iconMarkup(name: string, color: string): string {
  const common = `fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"`;
  switch (name) {
    case "house": return `<path d="M190 360 500 120l310 240v370H190z" fill="#fff" stroke="${color}" stroke-width="14"/><path d="M440 730V500h120v230M300 430h90v90h-90zM610 430h90v90h-90z" ${common}/>`;
    case "car": return '<path d="m170 630 68-188q28-70 104-70h332q70 0 104 72l74 186v134H170z" fill="#fff" stroke="' + color + '" stroke-width="18"/><path d="m300 405-65 175h552l-70-175z" fill="#bfe4ee" stroke="' + color + '" stroke-width="13"/><path d="M352 418v152m286-152v152" stroke="#8fbac8" stroke-width="10"/><circle cx="340" cy="752" r="74" fill="#34475a"/><circle cx="340" cy="752" r="35" fill="#d8e5e9"/><circle cx="700" cy="752" r="74" fill="#34475a"/><circle cx="700" cy="752" r="35" fill="#d8e5e9"/><path d="M185 644h48m609 0h43" stroke="#e7af4d" stroke-width="16" stroke-linecap="round"/>';
    case "lease": return '<rect x="100" y="140" width="800" height="560" rx="35" fill="#eaf4f4"/><path d="M100 615h800v110H100z" fill="#e6ddcd"/><g transform="translate(190 190) scale(.72)">' + iconMarkup("car", color) + '</g>' + characterMarkup(55, 300, .78, 1, "give") + characterMarkup(745, 305, .76, 0, "gesture") + '<g filter="url(#soft-shadow)"><rect x="390" y="340" width="190" height="145" rx="16" fill="#fff" stroke="' + color + '" stroke-width="11"/><path d="M425 380h120m-120 35h105m-105 35h80" stroke="#8ca9b2" stroke-width="9" stroke-linecap="round"/><circle cx="655" cy="640" r="34" fill="#e5b84a"/><circle cx="655" cy="640" r="18" fill="#fff5d4"/><path d="M676 640h55m-25 0v24m-17-24v16" stroke="#b68627" stroke-width="12" stroke-linecap="round"/></g>';
    case "magnifier": return `<rect x="200" y="250" width="440" height="450" rx="28" fill="#fff" stroke="${color}" stroke-width="14"/><path d="M300 360h240m-240 90h170m-170 90h210" ${common}/><circle cx="670" cy="590" r="150" fill="#d9efff" fill-opacity=".8" stroke="${color}" stroke-width="22"/><path d="m780 700 125 125" stroke="${color}" stroke-width="54" stroke-linecap="round"/><circle cx="670" cy="590" r="58" fill="#f3c65e"/><path d="M640 590h60m-30-30v60" stroke="#fff" stroke-width="14" stroke-linecap="round"/>`;
    case "perishable": return `<path d="M210 660q0-250 290-250t290 250v90H210z" fill="#f1d7a6" stroke="${color}" stroke-width="14"/><path d="M250 650h500" stroke="${color}" stroke-width="14"/><circle cx="390" cy="555" r="78" fill="#f27062"/><path d="M375 476q35-55 82-24-20 52-82 24z" fill="#67a975"/><circle cx="590" cy="565" r="72" fill="#f6c94e"/><path d="M585 493q15-48 58-38-4 43-58 38z" fill="#67a975"/><circle cx="730" cy="300" r="116" fill="#fff" stroke="${color}" stroke-width="14"/><path d="M730 220v86l55 34" ${common}/><path d="m650 372 160-160" stroke="#e78a68" stroke-width="15" stroke-linecap="round"/>`;
    case "bike": return '<circle cx="270" cy="690" r="150" fill="#fff" stroke="' + color + '" stroke-width="20"/><circle cx="730" cy="690" r="150" fill="#fff" stroke="' + color + '" stroke-width="20"/><path d="m270 690 190-295 175 295H270l100-164h255m-125-131h115m-37 0 83 48" fill="none" stroke="' + color + '" stroke-width="25" stroke-linecap="round" stroke-linejoin="round"/><circle cx="460" cy="395" r="31" fill="#e8b443"/>' + characterMarkup(350, 180, .76, 0, "work");
    case "insignificant": return '<rect x="170" y="160" width="660" height="610" rx="44" fill="#fff" stroke="' + color + '" stroke-width="15" filter="url(#soft-shadow)"/><path d="M250 275h500M250 350h280M250 425h380" stroke="#c4d3d8" stroke-width="20" stroke-linecap="round"/><path d="m260 620 90 88 210-230" fill="none" stroke="#4fbd85" stroke-width="38" stroke-linecap="round" stroke-linejoin="round"/><circle cx="745" cy="225" r="18" fill="#e97868"/><circle cx="745" cy="225" r="62" fill="none" stroke="#e89b74" stroke-width="12" stroke-dasharray="13 14"/><path d="M705 270 625 350" stroke="#e89b74" stroke-width="13" stroke-linecap="round"/>' + characterMarkup(20, 330, .72, 2, "gesture");
    case "undeniable": return '<rect x="210" y="190" width="580" height="620" rx="34" fill="#fff" stroke="' + color + '" stroke-width="18"/><path d="M315 330h360M315 410h250M315 495h315" stroke="#b8c9d0" stroke-width="22" stroke-linecap="round"/><circle cx="500" cy="640" r="122" fill="#d8f1df" stroke="#5a9f72" stroke-width="12"/><path d="m430 640 52 54 105-122" fill="none" stroke="#39845c" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/>';
    case "admission": return '<path d="M95 95h810q35 0 35 35v205q0 35-35 35H565l-90 70v-70H95q-35 0-35-35V130q0-35 35-35z" fill="#fff" stroke="' + color + '" stroke-width="14" filter="url(#soft-shadow)"/><path d="m347 238 63 60 135-140" fill="none" stroke="#57a97a" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"/><text x="665" y="235" font-family="Arial,sans-serif" font-size="40" font-weight="700" fill="#345867">Ja, das stimmt.</text>' + characterMarkup(165, 350, .82, 1, "admit") + characterMarkup(635, 360, .78, 0, "gesture");
    case "company-owner": return '<rect x="145" y="110" width="710" height="470" rx="32" fill="#e5f1f2" stroke="#c5d8dc" stroke-width="12"/><path d="M500 110v470M145 345h710" stroke="#fff" stroke-width="17"/><rect x="197" y="177" width="222" height="107" rx="16" fill="#c6e3eb"/><path d="M225 253h164m-135-45h92" stroke="#99bdc7" stroke-width="10" stroke-linecap="round"/><rect x="590" y="177" width="220" height="107" rx="16" fill="#c6e3eb"/><path d="M620 255h160" stroke="#99bdc7" stroke-width="10" stroke-linecap="round"/><path d="M90 655h820v55H90z" fill="#9a765c"/><path d="M145 710v90m710-90v90" stroke="#7d5f4b" stroke-width="24"/><rect x="170" y="522" width="192" height="137" rx="16" fill="#263a50"/><rect x="184" y="538" width="164" height="103" rx="9" fill="#a7d5df"/><path d="M208 615h119m-98-25h62" stroke="#5d98a8" stroke-width="9" stroke-linecap="round"/><path d="M720 585q-10-100 75-100 82 0 70 100z" fill="#dcba8e"/><path d="M763 480q15-72 44 0m-45 22q-72-36-57-82 58-1 84 71m18 9q58-59 92-22-8 56-78 56" fill="#79aa83"/>' + characterMarkup(365, 150, .9, 0, "work");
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
    case "person": return '<rect x="180" y="170" width="640" height="430" rx="30" fill="#e5f1f2"/><path d="M500 170v430M180 380h640" stroke="#fff" stroke-width="16"/><path d="M95 660h810v55H95z" fill="#99775f"/>' + characterMarkup(360, 155, .9, 0, "stand");
    case "compare": return `<circle cx="280" cy="610" r="80" fill="#f5c86a"/><path d="M530 680 720 290l190 390z" fill="#86c6a4"/><path d="M160 790h720M450 445h100m-75-50 75 50-75 50" ${common}/>`;
    case "conversation": return `<path d="M140 200h420q50 0 50 50v230q0 50-50 50H330l-120 100v-100h-70q-50 0-50-50V250q0-50 50-50z" fill="#fff" stroke="${color}" stroke-width="12"/><path d="M500 420h300q50 0 50 50v180q0 50-50 50h-70v90L610 700H500q-50 0-50-50" fill="#e4f5e8" stroke="${color}" stroke-width="12"/><circle cx="250" cy="370" r="16" fill="${color}"/><circle cx="350" cy="370" r="16" fill="${color}"/><circle cx="450" cy="370" r="16" fill="${color}"/>`;
    case "heart": return `<path d="M500 790S170 590 170 360c0-190 260-210 330-40 70-170 330-150 330 40 0 230-330 430-330 430z" fill="#f26b77" stroke="#b83452" stroke-width="14"/><path d="M235 500h145l55-110 75 230 65-130h185" ${common}/>`;
    case "coins": return `<ellipse cx="500" cy="680" rx="270" ry="80" fill="#e9ae39"/><path d="M230 580v100q0 80 270 80t270-80V580" fill="#f3c85b" stroke="#a87517" stroke-width="12"/><ellipse cx="500" cy="565" rx="270" ry="80" fill="#ffd977" stroke="#a87517" stroke-width="12"/><path d="M500 495v140m-55-105q10-35 60-35t55 33q0 30-60 40t-60 40q0 40 65 40t65-38" ${common}/>`;
    case "plant": return '<path d="M500 775V440m0 170q-230 0-230-215 220 0 230 195m0-90q0-225 230-225 0 210-230 225" fill="#91c887" stroke="#4b8f65" stroke-width="16"/><path d="m486 520-30 44 36 23-31 57" fill="none" stroke="#a95e55" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/><path d="M500 775h-210m210 0h210" stroke="#725841" stroke-width="28" stroke-linecap="round"/><path d="m188 772 110-105 75 55 78-101 88 80 93-110 180 181" fill="#dce9ef" stroke="#879eaa" stroke-width="12"/><circle cx="787" cy="237" r="64" fill="#fff" stroke="' + color + '" stroke-width="14"/><path d="m752 237 25 25 47-55" fill="none" stroke="#57a97a" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>';
    case "award": return '<circle cx="500" cy="360" r="155" fill="#ffe09a" stroke="#d09a2b" stroke-width="14" filter="url(#soft-shadow)"/><path d="m405 492-50 290 145-92 145 92-50-290" fill="#6ab49b"/><path d="m500 250 35 70 77 11-56 54 14 77-70-37-70 37 14-77-56-54 77-11z" fill="#fff"/><path d="M170 650h660v56H170z" fill="#9b765c"/>' + characterMarkup(220, 260, .68, 1, "give") + characterMarkup(590, 270, .68, 0, "gesture");
    case "buildings": return `<path d="M170 760V350h260v410M570 760V220h260v540" fill="#fff" stroke="${color}" stroke-width="14"/><path d="M220 420h60v70h-60zm100 0h60v70h-60zm-100 120h60v70h-60zm100 0h60v70h-60zm200-230h60v75h-60zm100 0h60v75h-60zm-100 135h60v75h-60zm100 0h60v75h-60z" fill="#9dc7d5"/>`;
    case "browser": return `<rect x="140" y="190" width="720" height="530" rx="30" fill="#fff" stroke="${color}" stroke-width="14"/><path d="M140 290h720" ${common}/><circle cx="205" cy="240" r="18" fill="#f17878"/><circle cx="265" cy="240" r="18" fill="#f3ca62"/><circle cx="325" cy="240" r="18" fill="#76c994"/><rect x="230" y="365" width="540" height="65" rx="18" fill="#d9eaf4"/><rect x="230" y="475" width="235" height="180" rx="18" fill="#c5e5d5"/><rect x="505" y="475" width="265" height="28" rx="14" fill="#9bb7c4"/><rect x="505" y="525" width="220" height="20" rx="10" fill="#c0d2d8"/>`;
    default: return mappedSceneMarkup(name, color);
  }
}

function makeSvg(word: string, meaning: string, pos: string, example: string): string {
  const scene = sceneFor(word, meaning, pos, example);
  const hue = hash(normalizeWord(word)) % 360;
  const color = `hsl(${hue} 42% 38%)`;
  const label = escapeXml(scene.label.slice(0, 56));
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" role="img" aria-label="' + escapeXml(word) + ' — ' + label + '">' +
    '<defs><linearGradient id="canvas" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbfcf8"/><stop offset="1" stop-color="#e7f0ef"/></linearGradient><linearGradient id="sceneGlow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(' + hue + ' 58% 95%)"/><stop offset="1" stop-color="#f7f5ed"/></linearGradient><linearGradient id="cloth" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#456b91"/><stop offset="1" stop-color="#253f63"/></linearGradient><linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c89d77"/><stop offset="1" stop-color="#987153"/></linearGradient><filter id="soft-shadow" x="-30%" y="-30%" width="160%" height="170%"><feGaussianBlur in="SourceAlpha" stdDeviation="12" result="blur"/><feOffset dy="12" result="offset"/><feComponentTransfer><feFuncA type="linear" slope=".17"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter><clipPath id="sceneClip"><rect x="55" y="55" width="890" height="760" rx="60"/></clipPath></defs>' +
    '<rect width="1000" height="1000" rx="72" fill="url(#canvas)"/><rect x="55" y="55" width="890" height="760" rx="60" fill="url(#sceneGlow)" filter="url(#soft-shadow)"/><g clip-path="url(#sceneClip)"><circle cx="815" cy="165" r="132" fill="#fff" opacity=".52"/><path d="M55 730q205-84 400-10t490-8v112H55z" fill="hsl(' + hue + ' 28% 86%)"/><path d="M80 782h840" stroke="#fff" stroke-width="14" opacity=".62"/><g>' + iconMarkup(scene.icon, color) + '</g></g><rect x="90" y="845" width="820" height="90" rx="32" fill="#fff" filter="url(#soft-shadow)"/><text x="500" y="902" text-anchor="middle" font-family="Arial,sans-serif" font-size="38" font-weight="700" fill="#263a50">' + label + '</text></svg>';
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
  try {
    const raw = await req.text();
    if (new TextEncoder().encode(raw).length > 8192) return json({ error: "Request too large." }, 413, origin);
    const input = JSON.parse(raw) as Record<string, unknown>;
    const word = safeText(input?.word);
    const meaning = safeMeaning(input?.vietnameseMeaning || input?.meaning || "");
    const partOfSpeech = safeText(input?.partOfSpeech || "", 40);
    const example = safeExample(input?.example);
    if (!word) return json({ error: "A valid German vocabulary word is required." }, 400, origin);

    // Never trust client-supplied IP forwarding headers. Members receive a
    // per-user distributed bucket; guests share a bounded project-wide bucket.
    const authenticatedUserId = await verifySignedInUser(req);
    const rateLimitScope = authenticatedUserId ? "member:" + authenticatedUserId : "guest:global";
    const rateLimit = await consumeDistributedRateLimit(rateLimitScope, authenticatedUserId ? 60 : 300);
    if (!rateLimit) return json({ error: "Rate limit exceeded." }, 429, origin);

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
    if (Array.isArray(existing) && existing[0] && Number(existing[0].template_version) === TEMPLATE_VERSION &&
        String(existing[0].meaning || "") === meaning && String(existing[0].part_of_speech || "") === partOfSpeech) {
      return json(responseAsset(existing[0], true), 200, origin);
    }

    const svg = makeSvg(word, meaning, partOfSpeech, example);

    // Guest requests may receive an ephemeral illustration, but may not write
    // shared assets through the service-role client. Persist only after the
    // access token has been verified against Supabase Auth.
    if (!authenticatedUserId) {
      return json(responseAsset({ svg_content: svg }, true), 200, origin);
    }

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

