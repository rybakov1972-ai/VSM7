import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { translateText } from "../src/i18n/i18n.js";
import { RU } from "../src/i18n/ru.js";

const read = (p) => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8");
const helpFiles = ["src/help/helpCardsA.js", "src/help/helpCardsB.js", "src/help/helpGlossary.js", "src/help/helpData.js"];

// Key glossary terms (docs/ru-glossary.md): each English label has exactly one Russian rendering,
// and no rejected variant is used anywhere in the Russian UI, help cards or glossary.
test("S3* / audit is rendered only as «проверки и обследования» (Walker p. 188)", () => {
  const expected = {
    "Audit": "Проверки и обследования",
    "System 3* — Audit": "Система 3* — Проверки",
    "S3* Monitor": "S3* Проверки",
    "S3* · Monitor": "S3* · Проверки",
    "b · System 3* audit": "b · Проверки и обследования Системы 3*",
    "Audit (sporadic probe)": "Проверки и обследования (выборочная проверка)",
    "Auditing & Real-Life Information": "Проверки, обследования и информация о реальности",
    "Audit management": "Проверки и обследования",
    "System 3*": "Система 3*",
  };
  for (const [en, ru] of Object.entries(expected)) assert.equal(translateText(en), ru, en);
  const bad = /аудит|ревизионн\w* комисси/i;
  for (const [k, v] of Object.entries(RU)) {
    if (/audit/i.test(k)) assert.ok(!bad.test(v), k + " => " + v);
    assert.ok(!/ревизионн\w* комисси/i.test(v), k);
  }
  for (const f of helpFiles) {
    const text = read(f).split("\n").filter((l) => !/^\s*kw:/.test(l)).join("\n"); // search keywords keep «аудит» so the English query still finds S3*
    // Russian strings only: look at the Russian halves is hard, so flag any Cyrillic "аудит" stem.
    assert.ok(!/[Аа]удит/.test(text), f + " uses «аудит»");
  }
  // «Ревизионная группа» is allowed only as the translation of Audit Group.
  const gloss = read("src/help/helpGlossary.js");
  for (const line of gloss.split("\n")) if (/Ревизионная группа/.test(line)) assert.ok(line.includes('"Audit Group"'), line);
});

test("VSM7 terms KBC and Six Pack have a single Russian rendering", () => {
  for (const [k, v] of Object.entries(RU)) {
    if (/\bKBC\b/.test(k)) assert.ok(!/\bKBC\b/.test(v), k + " => " + v);
    if (/six pack/i.test(k)) assert.ok(/шестёрк/i.test(v) && !/^[^«]*six pack/i.test(v), k + " => " + v);
  }
  assert.ok(!/Ключевые критерии покупки \(KBC\)/.test(read("src/help/helpCardsA.js")));
});

test("core VSM terms keep one Russian stem across the dictionary", () => {
  const stems = [
    [/metasystem/i, /метасистем/i, /мегасистем/i],
    [/variety/i, /разнообраз/i, /множественност|многообрази/i],
    [/recursion/i, /рекурс/i, null],
    [/algedonic/i, /алгедоническ/i, null],
    [/homeostat/i, /гомеостат/i, null],
    [/cohesion/i, /связност/i, /сплоч/i],
    [/resource bargain/i, /ресурсн\w* соглашен/i, null],
    [/environment/i, /сред/i, /окружающ/i],
  ];
  for (const [en, good, bad] of stems) {
    for (const [k, v] of Object.entries(RU)) {
      if (!en.test(k)) continue;
      if (bad) assert.ok(!bad.test(v), k + " => " + v);
    }
  }
  assert.equal(translateText("Environment - Operation"), "Среда — операционная деятельность");
  
});

test("previously English labels and export headings are translated", () => {
  const expected = {
    "Normative": "Нормативная",
    "Strategic": "Стратегическая",
    "Operative": "Операционная",
    "Coordinative": "Координационная",
    "Dependency / Requirement": "Зависимость / требование",
    "R-1 · Nested operative systems": "R-1 · Вложенные операционные системы",
    "R+1 · Parent system": "R+1 · Родительская система",
  };
  for (const [en, ru] of Object.entries(expected)) assert.equal(translateText(en), ru, en);
});

test("language modes include RU+EN and the glossary doc exists", () => {
  const src = read("src/i18n/i18n.js");
  assert.ok(src.includes('["ru", "ruen", "en"]'));
  assert.ok(src.includes("RU+EN"));
  assert.ok(read("docs/ru-glossary.md").includes("Найденные варианты"));
});
