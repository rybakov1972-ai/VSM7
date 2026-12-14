import test from "node:test";
import assert from "node:assert/strict";
import { translateText, googleTranslateUrl } from "../src/i18n/i18n.js";
import { RU, RU_PATTERNS } from "../src/i18n/ru.js";

test("RU dictionary translates core navigation labels", () => {
  assert.equal(translateText("Operative Units"), "Операционные единицы");
  assert.equal(translateText("  Project overview "), "  Обзор проекта ");
  assert.equal(translateText("Step III"), "Шаг III");
});

test("RU patterns translate dynamic labels and keep model codes", () => {
  assert.equal(translateText("Export · Step IV"), "Экспорт · Шаг IV");
  assert.equal(translateText("SCT-001 contribution of System in Focus"), "SCT-001: вклад — Система в фокусе");
});

test("unknown strings, numbers and user data are left untouched", () => {
  assert.equal(translateText("EU AI Solutions SE"), null);
  assert.equal(translateText("42"), null);
  assert.equal(translateText(""), null);
});

test("dictionary is well-formed", () => {
  assert.ok(Object.keys(RU).length > 500);
  for (const [k, v] of Object.entries(RU)) { assert.equal(typeof v, "string"); assert.ok(v.length > 0, k); }
  for (const [src] of RU_PATTERNS) new RegExp(src);
});

test("Other languages link goes through Google Translate with the page URL", () => {
  const u = googleTranslateUrl("https://example.org/VSM7/#/step1/sif");
  assert.ok(u.startsWith("https://translate.google.com/translate?"));
  assert.ok(u.includes(encodeURIComponent("https://example.org/VSM7/#/step1/sif")));
});
