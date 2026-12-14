// VSM10 beta — client-side keyword / fuzzy search over help cards and glossary. No network, no LLM.
export function normalize(s) {
  return String(s || "").toLowerCase().replace(/ё/g, "е").replace(/[–—−]/g, "-");
}

export function tokenize(s) {
  return (normalize(s).match(/[\p{L}\p{N}]+(?:\*|[.+-][\p{N}]+)?/gu) || []).filter((t) => t.length > 1 || /\d/.test(t));
}

const RU_ENDINGS = /(ыми|ими|ого|его|ому|ему|ами|ями|ов|ев|ей|ой|ий|ый|ая|яя|ое|ее|ые|ие|ых|их|ую|юю|ом|ем|ах|ях|ам|ям|ся|а|я|о|е|ы|и|у|ю|ь|й)$/;
export function stem(token) {
  if (/^[a-z0-9*.+-]+$/.test(token)) {
    // English / codes: crude plural and -ing/-ed stripping for words only
    return /^[a-z]{5,}$/.test(token) ? token.replace(/(ing|ed|es|s)$/, "") : token;
  }
  let t = token;
  for (let i = 0; i < 2 && t.length > 4; i++) t = t.replace(RU_ENDINGS, "");
  return t;
}

export function editDistanceAtMostOne(a, b) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (a.length < b.length) j++;
    else { i++; j++; }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

// Score of a query stem against a document stem: 3 exact, 2 prefix, 1 fuzzy, 0 none.
function matchScore(q, d) {
  if (q === d) return 3;
  if (q.length >= 3 && d.length >= 3 && (d.startsWith(q) || q.startsWith(d))) return 2;
  if (q.length >= 5 && d.length >= 5 && editDistanceAtMostOne(q, d)) return 1;
  return 0;
}

function fieldStems(text) {
  return [...new Set(tokenize(text).map(stem))];
}

export function buildIndex(cards, glossary) {
  const docs = [];
  for (const c of cards) {
    const fields = [];
    for (const lang of ["ru", "en"]) {
      const i = lang === "ru" ? 0 : 1;
      fields.push({ w: 5, stems: fieldStems(c.title[i]) });
      fields.push({ w: 4, stems: fieldStems(c.kw[i]) });
      fields.push({ w: 1.5, stems: fieldStems(c.summary[i]) });
      fields.push({ w: 1, stems: fieldStems(c.steps[i].join(" ") + " " + c.example[i]) });
    }
    docs.push({ kind: "card", id: c.id, ref: c, fields });
  }
  for (const g of glossary) {
    docs.push({ kind: "term", id: g.id, ref: g, fields: [
      { w: 6, stems: fieldStems(g.en + " " + g.ru) },
      { w: 1.5, stems: fieldStems(g.def.ru + " " + g.def.en) },
    ] });
  }
  return docs;
}

const STOP = new Set(["что","как","это","для","при","или","где","какой","какая","какие","чем","зачем","the","and","what","how","is","are","of","to","in","for","does","do","why","can","with"]);

export function search(index, query, { limit = 8 } = {}) {
  const qs = [...new Set(tokenize(query).filter((t) => !STOP.has(t)).map(stem))];
  if (!qs.length) return [];
  const need = qs.length === 1 ? 1 : Math.ceil(qs.length / 2);
  const out = [];
  for (const d of index) {
    let total = 0, matched = 0;
    for (const q of qs) {
      let best = 0;
      for (const f of d.fields) {
        let fb = 0;
        for (const s of f.stems) { const m = matchScore(q, s); if (m > fb) fb = m; if (fb === 3) break; }
        if (fb) best = Math.max(best, fb * f.w);
      }
      if (best) { matched++; total += best; }
    }
    if (matched >= need) out.push({ kind: d.kind, id: d.id, ref: d.ref, score: total + matched * 2 });
  }
  out.sort((a, b) => b.score - a.score || (a.kind === "card" ? -1 : 1));
  return out.slice(0, limit);
}
