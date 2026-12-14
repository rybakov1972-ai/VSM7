// VSM10 beta — help popover: pure HTML builders (no DOM access, unit-testable).
import { CARD_BY_ID, WALKER_ATTRIBUTION, BASIS_NOTE, VIDEO } from "./helpData.js?v=20261214-vsm10-help3";

export const UI = {
  ru: {
    button: "Помощь по этому экрану",
    title: "Подсказка",
    close: "Закрыть подсказку",
    summary: "Коротко",
    source: "Источник",
    tutorial: "Что делать",
    example: "Пример",
    ask: "Задайте вопрос…",
    askLabel: "Задайте вопрос по VSM или по этому экрану",
    results: "Результаты поиска",
    none: "Ничего не найдено. Попробуйте другие слова: например «подотчётность», «S3», «разнообразие».",
    back: "← К подсказке для этого экрана",
    term: "Термин",
    card: "Подсказка",
    pulse: "Пульсация кнопки",
    hide: "Скрыть кнопку «?»",
    show: "Показать подсказки «?»",
    hint: "Клавиша «?» открывает подсказку, Esc закрывает.",
    pages: "с.",
    licence: "Краткое изложение; полный текст — в руководстве. Лицензия CC BY-NC-SA 4.0.",
  },
  en: {
    button: "Help for this screen",
    title: "Help",
    close: "Close help",
    summary: "In short",
    source: "Source",
    tutorial: "What to do",
    example: "Example",
    ask: "Ask a question…",
    askLabel: "Ask a question about the VSM or this screen",
    results: "Search results",
    none: "Nothing found. Try other words, e.g. “accountability”, “S3”, “variety”.",
    back: "← Back to help for this screen",
    term: "Term",
    card: "Help card",
    pulse: "Pulsing button",
    hide: "Hide the “?” button",
    show: "Show help “?”",
    hint: "The “?” key opens help, Esc closes it.",
    pages: "p.",
    licence: "A condensed summary; see the guide for the full text. Licence CC BY-NC-SA 4.0.",
  },
};

export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

const L = (lang) => (lang === "en" ? 1 : 0);

export function renderCard(card, lang) {
  const i = L(lang), t = UI[lang === "en" ? "en" : "ru"];
  const refs = card.refs.map((r) => "<li><strong>" + esc(t.pages + " " + r[0]) + "</strong> — " + esc(r[1 + i]) + "</li>").join("");
  return (
    '<article class="vsm10-help-card" data-card="' + esc(card.id) + '">' +
    '<h2 id="vsm10-help-title" tabindex="-1">' + esc(card.title[i]) + (i ? "" : ' <span class="vsm10-help-en" translate="no">(' + esc(card.title[1]) + ')</span>') + "</h2>" +
    "<h3>" + esc(t.summary) + "</h3><p>" + esc(card.summary[i]) + "</p>" +
    "<h3>" + esc(t.tutorial) + "</h3><ol>" + card.steps[i].map((x) => "<li>" + esc(x) + "</li>").join("") + "</ol>" +
    "<h3>" + esc(t.example) + '</h3><p class="vsm10-help-example">' + esc(card.example[i]) + "</p>" +
    '<div class="vsm10-help-source"><h3>' + esc(t.source) + "</h3>" +
    "<p>" + esc(WALKER_ATTRIBUTION[lang === "en" ? "en" : "ru"]) + "</p>" +
    (refs ? "<ul>" + refs + "</ul>" : "") +
    "<p>" + esc(BASIS_NOTE[card.basis][lang === "en" ? "en" : "ru"]) + "</p></div>" +
    "</article>"
  );
}

export function renderTerm(term, lang) {
  const i = L(lang), t = UI[lang === "en" ? "en" : "ru"];
  const pages = term.pages ? " · " + t.pages + " " + term.pages : "";
  const src = term.src === "walker" ? WALKER_ATTRIBUTION[lang === "en" ? "en" : "ru"] + pages : BASIS_NOTE.vsm7[lang === "en" ? "en" : "ru"];
  return (
    '<article class="vsm10-help-card" data-term="' + esc(term.id) + '">' +
    '<h2 id="vsm10-help-title" tabindex="-1">' + esc(i ? term.en : term.ru) + "</h2>" +
    '<p class="vsm10-help-alt">' + esc(i ? term.ru : term.en) + "</p>" +
    "<p>" + esc(term.def[lang === "en" ? "en" : "ru"]) + "</p>" +
    '<div class="vsm10-help-source"><h3>' + esc(t.source) + "</h3><p>" + esc(src) + "</p></div></article>"
  );
}

export function renderResults(results, lang, query) {
  const i = L(lang), t = UI[lang === "en" ? "en" : "ru"];
  if (!results.length) return '<p class="vsm10-help-none" role="status">' + esc(t.none) + "</p>";
  return (
    '<h3 id="vsm10-help-results-h">' + esc(t.results) + ' — «' + esc(query) + "»</h3>" +
    '<ul class="vsm10-help-results" aria-labelledby="vsm10-help-results-h">' +
    results.map((r) => {
      const label = r.kind === "card" ? r.ref.title[i] + (i ? "" : " (" + r.ref.title[1] + ")") : (i ? r.ref.en : r.ref.ru + " (" + r.ref.en + ")");
      const kind = r.kind === "card" ? t.card : t.term;
      return '<li><button type="button" class="vsm10-help-result" data-kind="' + r.kind + '" data-id="' + esc(r.id) + '"><span class="vsm10-help-kind">' + esc(kind) + "</span> " + esc(label) + "</button></li>";
    }).join("") + "</ul>"
  );
}

export function renderVideo(lang) {
  const t = VIDEO.title[lang === "en" ? "en" : "ru"];
  return '<p class="vsm10-help-video"><a href="' + esc(VIDEO.url) + '" target="_blank" rel="noopener noreferrer">▶ ' + esc(t) + "</a></p>";
}

export function cardFor(id) {
  return CARD_BY_ID[id] || CARD_BY_ID.generic;
}
