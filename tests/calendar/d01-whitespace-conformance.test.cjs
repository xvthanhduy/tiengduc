"use strict";

// Shared D01 corpus: JavaScript behavior is executable here.
// PostgreSQL parity is only statically inspected in this test; SQL runtime
// execution must occur later on an explicitly approved Development database.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const corpus = JSON.parse(fs.readFileSync(path.join(__dirname, "d01-whitespace-cases.json"), "utf8"));
const sql = fs.readFileSync(path.join(__dirname, "../../supabase/migrations/20261219090000_create_sierra_calendar_cloud_v1.sql"), "utf8");

test("D01 corpus JavaScript trim results match every expected value", () => {
  for (const item of corpus.cases) {
    assert.equal(item.input.trim(), item.expected, item.name);
  }
});

test("D01 corpus covers the exact approved ECMAScript code-point list", () => {
  const expected = [
    0x0009,0x000A,0x000B,0x000C,0x000D,0x0020,0x00A0,0x1680,
    0x2000,0x2001,0x2002,0x2003,0x2004,0x2005,0x2006,0x2007,0x2008,0x2009,0x200A,
    0x2028,0x2029,0x202F,0x205F,0x3000,0xFEFF
  ].map(cp => "U+" + cp.toString(16).toUpperCase().padStart(4, "0"));
  assert.deepEqual(corpus.codePoints, expected);
});

test("SQL statically uses the explicit D01 set for all four canonical text constraints", () => {
  const literal = String.raw`U&'\\0009\\000A\\000B\\000C\\000D\\0020\\00A0\\1680\\2000\\2001\\2002\\2003\\2004\\2005\\2006\\2007\\2008\\2009\\200A\\2028\\2029\\202F\\205F\\3000\\FEFF'`;
  assert.equal((sql.match(/btrim\((?:title|source|target), U&'/g) || []).length, 4);
  assert.equal((sql.match(new RegExp(literal.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\\\$&"), "g")) || []).length, 4);
  assert.match(sql, /target is null or \(target = btrim\(target, U&'/);
});
