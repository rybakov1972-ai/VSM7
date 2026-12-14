import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseAppHash } from "../src/presentation/shared/appRouting.js";
import { CARDS, CARD_BY_ID, GLOSSARY, SEARCH_INDEX, cardIdForRoute, WALKER_ATTRIBUTION } from "../src/help/helpData.js";
import { search, tokenize, stem, editDistanceAtMostOne } from "../src/help/helpSearch.js";
import { renderCard, renderTerm, renderResults, UI, esc } from "../src/help/helpView.js";

const routingSrc = readFileSync(new URL("../src/presentation/shared/appRouting.js", import.meta.url), "utf8");
function setFromSource(name) {
  const m = routingSrc.match(new RegExp("const " + name + " = new Set\\(\\[([^\\]]*)\\]\\)"));
  assert.ok(m, "cannot find " + name);
  return m[1].split(",").map((s) => s.trim().replace(/^"|"$/g, "")).filter(Boolean);
}

test("every app route has its own help card (not the generic fallback)", () => {
  const views = setFromSource("routeViews");
  const hashes = [];
  for (const v of views) {
    if (v === "step1") setFromSource("step1Routes").forEach((s) => hashes.push("#/step1/" + s));
    else if (v === "step2") setFromSource("step2Routes").forEach((s) => hashes.push("#/step2/" + s));
    else if (v === "step3") setFromSource("step3Routes").forEach((s) => hashes.push("#/step3/" + s));
    else if (v === "step5") setFromSource("step5Systems").forEach((s) => hashes.push("#/step5/S" + s));
    else if (v === "step6") setFromSource("step6Routes").forEach((s) => hashes.push("#/step6/" + s));
    else if (v === "step7") setFromSource("step7Routes").forEach((s) => hashes.push("#/step7/" + s));
    else hashes.push("#/" + v);
  }
  assert.ok(hashes.length >= 30, "expected ~31 routes, got " + hashes.length);
  for (const h of hashes) {
    const id = cardIdForRoute(parseAppHash(h));
    assert.notEqual(id, "generic", "no card for " + h);
    assert.ok(CARD_BY_ID[id], "missing card " + id + " for " + h);
  }
});

test("unknown routes fall back to the generic card", () => {
  assert.equal(cardIdForRoute({ view: "nonexistent" }), "generic");
});

test("each card is complete in RU and EN", () => {
  const ids = new Set();
  for (const c of CARDS) {
    assert.ok(!ids.has(c.id), "duplicate " + c.id); ids.add(c.id);
    for (const f of ["title", "summary", "example", "kw"]) {
      assert.equal(c[f].length, 2, c.id + "." + f);
      assert.ok(c[f][0].length > 3 && c[f][1].length > 3, c.id + "." + f + " empty");
    }
    assert.ok(/[А-Яа-я]/.test(c.summary[0]) && !/[А-Яа-я]/.test(c.summary[1]), c.id + " language mix-up");
    assert.equal(c.steps.length, 2);
    for (const i of [0, 1]) assert.ok(c.steps[i].length >= 2 && c.steps[i].length <= 4, c.id + " steps " + i);
    assert.ok(["walker", "vsm7"].includes(c.basis));
    if (c.basis === "walker") assert.ok(c.refs.length >= 1, c.id + " needs Walker page refs");
    for (const r of c.refs) {
      assert.equal(r.length, 3);
      for (const n of r[0].match(/\d+/g)) assert.ok(+n >= 1 && +n <= 188, c.id + " bad page " + n);
    }
  }
});

test("glossary has the Walker p.188 terms with RU and EN definitions", () => {
  assert.ok(GLOSSARY.length >= 30);
  const walker = GLOSSARY.filter((g) => g.src === "walker");
  assert.ok(walker.length >= 25);
  for (const g of GLOSSARY) { assert.ok(g.ru && g.en && g.def.ru && g.def.en, g.id); if (g.src === "walker") assert.ok(g.pages, g.en + " needs a page"); }
});

test("search finds the right cards and terms (RU, EN, typos, stems)", () => {
  const top = (q) => search(SEARCH_INDEX, q, { limit: 3 }).map((r) => r.id);
  assert.ok(top("подотчётность").includes("step7.7.2"));
  assert.ok(top("подотчетность").includes("step7.7.2"), "ё/е normalisation");
  assert.ok(top("разнообразие эшби")[0].startsWith("g") || top("разнообразие эшби").includes("step2.assessment"));
  assert.ok(top("как гасить колебания").includes("step5.2"));
  assert.ok(top("s3*").includes("step5.3*"));
  assert.ok(top("accountability").includes("step7.7.2"));
  assert.ok(top("subsidiarity").includes("step4"));
  assert.ok(top("субсидиарность").includes("step4"));
  assert.ok(top("центр периферия").includes("step4"));
  assert.ok(top("разнобразие").length > 0, "one-letter typo still matches");
  assert.ok(top("policy").some((id) => id === "step5.5" || GLOSSARY.find((g) => g.id === id)?.en.startsWith("Policy")));
  assert.deepEqual(top("zzzzqqq"), []);
  assert.deepEqual(top(""), []);
});

test("search helpers", () => {
  assert.ok(tokenize("S3*").includes("s3*"));
  assert.ok(tokenize("Шаг 7.1").includes("7.1"));
  assert.deepEqual(tokenize("Ёлка"), ["елка"]);
  assert.equal(stem("подотчетности"), stem("подотчетность"));
  assert.ok(editDistanceAtMostOne("variety", "varity"));
  assert.ok(!editDistanceAtMostOne("variety", "valid"));
});

test("popover HTML carries attribution, page refs, tutorial, example and an ask box label", () => {
  const html = renderCard(CARD_BY_ID["step5.2"], "ru");
  assert.ok(html.includes("по: Jon Walker, The VSM Guide, CC BY-NC-SA"));
  assert.ok(html.includes("с. 77–79"));
  assert.ok(html.includes("<ol>") && html.includes("vsm10-help-example"));
  assert.ok(WALKER_ATTRIBUTION.en.startsWith("after: Jon Walker"));
  assert.equal(UI.ru.ask, "Задайте вопрос…");
  assert.ok(renderCard(CARD_BY_ID["step5.2"], "en").includes("p. 77–79"));
  assert.ok(renderTerm(GLOSSARY[0], "ru").includes("vsm10-help-card"));
  assert.ok(renderResults([], "ru", "x").includes('role="status"'));
  assert.equal(esc('<b onclick="x">&'), "&lt;b onclick=&quot;x&quot;&gt;&amp;");
});

test("accessibility and toggles are wired in help.js", () => {
  const src = readFileSync(new URL("../src/help/help.js", import.meta.url), "utf8");
  for (const needle of ["role=\"dialog\"", "aria-expanded", "aria-controls", "aria-label", "Escape", "prefers-reduced-motion", "vsm10-help-hidden", "vsm10-help-nopulse", "focus-visible", "role=\"search\"", "data-no-i18n"]) {
    assert.ok(src.includes(needle), "help.js should contain " + needle);
  }
});

test("index.html boots the help module", () => {
  assert.ok(readFileSync(new URL("../index.html", import.meta.url), "utf8").includes("bootHelp"));
});
