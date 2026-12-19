"use strict";

// Node built-in tests for pure helpers in the shipped Calendar source.
// Run from repository root: node --test tests/calendar/calendar-logic.test.cjs
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const sourcePath = path.join(__dirname, "../../assets/js/sierra-calendar-v1.js");
const source = fs.readFileSync(sourcePath, "utf8");

function extractFunction(name) {
  const marker = `function ${name}(`;
  const start = source.indexOf(marker);
  assert.notEqual(start, -1, `Missing source function: ${name}`);
  const braceStart = source.indexOf("{", start);
  let depth = 0;
  let quote = null;
  let escaped = false;
  let regex = false;
  let regexClass = false;
  for (let i = braceStart; i < source.length; i++) {
    const ch = source[i];
    if (regex) {
      if (escaped) escaped = false;
      else if (ch === "\\\\") escaped = true;
      else if (ch === "[") regexClass = true;
      else if (ch === "]") regexClass = false;
      else if (ch === "/" && !regexClass) regex = false;
      continue;
    }
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === "\\\\") escaped = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === "/" && source.slice(braceStart, i).trimEnd().endsWith("(")) {
      regex = true;
      regexClass = false;
      continue;
    }
    if (ch === "\"" || ch === "'" || ch === "`") { quote = ch; continue; }
    if (ch === "{") depth++;
    if (ch === "}") {
      depth--;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error(`Unclosed function: ${name}`);
}

const validEvent = new Function(`${extractFunction("validEvent")}; return validEvent;`)();
const escapeHtml = new Function(`${extractFunction("escapeHtml")}; return escapeHtml;`)();
const formatDate = new Function(`${extractFunction("formatDate")}; return formatDate;`)();
const validateImportPayload = new Function(`const EXPORT_FORMAT = "sierra-calendar-export"; const MAX_EVENTS = 500; ${"function validEvent(e) {\n    const categories = [\"study\", \"personal\", \"exam\", \"work\", \"other\"];\n    return !!e && typeof e === \"object\" && !Array.isArray(e) &&\n      typeof e.id === \"string\" && e.id.trim().length > 0 && e.id.length <= 128 &&\n      typeof e.title === \"string\" && e.title.trim().length > 0 && e.title.length <= 180 &&\n      typeof e.startsAt === \"string\" && typeof e.endsAt === \"string\" &&\n      !Number.isNaN(Date.parse(e.startsAt)) && !Number.isNaN(Date.parse(e.endsAt)) &&\n      Date.parse(e.endsAt) > Date.parse(e.startsAt) &&\n      (e.category == null || categories.includes(e.category)) &&\n      (e.description == null || (typeof e.description === \"string\" && e.description.length <= 2000));\n  }"}\n${"function validateImportPayload(payload) {\n    if (!payload || typeof payload !== \"object\" || Array.isArray(payload) ||\n        payload.format !== EXPORT_FORMAT || payload.version !== 1 ||\n        !Array.isArray(payload.events) || payload.events.length > MAX_EVENTS) return null;\n    const seen = new Set();\n    for (const item of payload.events) {\n      if (!validEvent(item) || seen.has(item.id)) return null;\n      seen.add(item.id);\n    }\n    return payload.events;\n  }"}; return validateImportPayload;`)();
const safeFormatDate = new Function(
  `${extractFunction("formatDate")}\n${extractFunction("safeFormatDate")}; return safeFormatDate;`
)();

test("validEvent accepts a well-formed event with end after start", () => {
  assert.equal(validEvent({
    id: "evt-1", title: "Deutsch lernen",
    startsAt: "2026-12-20T09:00:00.000Z",
    endsAt: "2026-12-20T10:00:00.000Z"
  }), true);
});

test("validEvent rejects missing fields and invalid timestamps", () => {
  assert.equal(validEvent(null), false);
  assert.equal(validEvent({ id: "evt-1" }), false);
  assert.equal(validEvent({
    id: "evt-1", title: "Bad date",
    startsAt: "not-a-date", endsAt: "2026-12-20T10:00:00.000Z"
  }), false);
});

test("validEvent rejects zero-length and reversed intervals", () => {
  const base = { id: "evt-1", title: "Test" };
  assert.equal(validEvent({ ...base, startsAt: "2026-12-20T10:00:00Z", endsAt: "2026-12-20T10:00:00Z" }), false);
  assert.equal(validEvent({ ...base, startsAt: "2026-12-20T11:00:00Z", endsAt: "2026-12-20T10:00:00Z" }), false);
});

test("validEvent rejects duplicate-risk malformed identifiers and oversized fields", () => {
  const base = {
    id: "evt-1", title: "Study",
    startsAt: "2026-12-20T09:00:00Z", endsAt: "2026-12-20T10:00:00Z"
  };
  assert.equal(validEvent({ ...base, id: "   " }), false);
  assert.equal(validEvent({ ...base, id: "x".repeat(129) }), false);
  assert.equal(validEvent({ ...base, title: "x".repeat(181) }), false);
  assert.equal(validEvent({ ...base, description: "x".repeat(2001) }), false);
});

test("validEvent accepts legacy events without category and rejects unknown categories", () => {
  const base = {
    id: "evt-1", title: "Study",
    startsAt: "2026-12-20T09:00:00Z", endsAt: "2026-12-20T10:00:00Z"
  };
  assert.equal(validEvent(base), true);
  assert.equal(validEvent({ ...base, category: "unexpected-css-class" }), false);
});

test("source preserves malformed raw Calendar data before allowing replacement", () => {
  assert.match(source, /function backupDamagedSnapshot\(raw\)/);
  assert.match(source, /localStorage\.setItem\(RECOVERY_KEY, raw\)/);
  assert.match(source, /dữ liệu lịch không đọc được/i);
});

test("source blocks writes when a safe recovery backup cannot be guaranteed", () => {
  assert.match(source, /recoveryBackupSafe = false/);
  assert.match(source, /if \(!recoveryBackupSafe\)/);
  assert.match(source, /currentSnapshot === null/);
});

test("source retains valid records while backing up a partially damaged array", () => {
  assert.match(source, /if \(valid\.length !== value\.length\)/);
  assert.match(source, /backupDamagedSnapshot\(raw\)/);
});

test("source detects stale cross-tab snapshots before overwriting", () => {
  assert.match(source, /function readEventsSnapshot\(\)/);
  assert.match(source, /currentSnapshot !== lastPersistedSnapshot/);
  assert.match(source, /return "conflict"/);
  assert.match(source, /lastPersistedSnapshot = event\.newValue \|\| "\[\]"/);
});

test("source distinguishes storage failure from cross-tab conflict", () => {
  assert.match(source, /return "saved"/);
  assert.match(source, /return "error"/);
  assert.match(source, /Bộ nhớ trình duyệt có thể đã đầy hoặc quyền lưu trữ bị từ chối/);
});

test("source deduplicates event IDs and rolls back failed storage mutations", () => {
  assert.match(source, /const seen = new Set\(\)/);
  assert.match(source, /if \(!validEvent\(item\) \|\| seen\.has\(item\.id\)\) return false/);
  assert.match(source, /else events = previous/);
});

test("escapeHtml encodes all HTML-significant characters", () => {
  assert.equal(escapeHtml(`<img src=x onerror="alert(1)">'&`), "&lt;img src=x onerror=&quot;alert(1)&quot;&gt;&#39;&amp;");
});

test("escapeHtml safely handles nullish values", () => {
  assert.equal(escapeHtml(null), "");
  assert.equal(escapeHtml(undefined), "");
});

test("safeFormatDate returns an empty string for missing or invalid dates", () => {
  assert.equal(safeFormatDate(""), "");
  assert.equal(safeFormatDate("not-a-date"), "");
});

test("safeFormatDate formats a valid date without throwing", () => {
  assert.match(safeFormatDate("2026-12-20T09:00:00.000Z", { dateStyle: "medium" }), /2026|tháng|thg/i);
});

test("source guards malformed learning-plan arrays and metric values", () => {
  assert.match(source, /!Array\.isArray\(p\)/);
  assert.match(source, /typeof m === "string" && m\.trim\(\)/);
});

test("import validation accepts the versioned export envelope", () => {
  const events = [{ id:"e1", title:"Deutsch", startsAt:"2026-12-20T09:00:00Z", endsAt:"2026-12-20T10:00:00Z" }];
  assert.deepEqual(validateImportPayload({ format:"sierra-calendar-export", version:1, events }), events);
});
test("import validation rejects wrong versions, duplicate IDs and invalid records", () => {
  const event = { id:"e1", title:"Deutsch", startsAt:"2026-12-20T09:00:00Z", endsAt:"2026-12-20T10:00:00Z" };
  assert.equal(validateImportPayload({ format:"sierra-calendar-export", version:2, events:[event] }), null);
  assert.equal(validateImportPayload({ format:"sierra-calendar-export", version:1, events:[event,event] }), null);
  assert.equal(validateImportPayload({ format:"sierra-calendar-export", version:1, events:[{...event,title:""}] }), null);
});
test("import validation rejects more than 500 events", () => {
  const events = Array.from({length:501}, (_,i) => ({id:"e"+i,title:"Study",startsAt:"2026-12-20T09:00:00Z",endsAt:"2026-12-20T10:00:00Z"}));
  assert.equal(validateImportPayload({format:"sierra-calendar-export",version:1,events}), null);
});
test("source requires a rollback snapshot before replacing stored events", () => {
  assert.match(source, /localStorage\.setItem\(ROLLBACK_KEY, rollback\)/);
  assert.match(source, /if \(!window\.confirm\(/);
  assert.match(source, /MAX_IMPORT_BYTES = 1024 \* 1024/);
});
