// VSM10 beta — help data module (RU + EN): cards per screen/step, glossary, route mapping, search index.
import { CARDS_A } from "./helpCardsA.js?v=20261214-vsm10-help3";
import { CARDS_B } from "./helpCardsB.js?v=20261214-vsm10-help3";
import { GLOSSARY } from "./helpGlossary.js?v=20261214-vsm10-help3";
import { buildIndex } from "./helpSearch.js?v=20261214-vsm10-help3";

export { GLOSSARY };
export const CARDS = [...CARDS_A, ...CARDS_B];
export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export const WALKER_ATTRIBUTION = {
  ru: "по: Jon Walker, The VSM Guide, CC BY-NC-SA 4.0 (русское цифровое издание, 2026)",
  en: "after: Jon Walker, The VSM Guide, CC BY-NC-SA 4.0 (Russian digital edition, 2026)",
};
export const BASIS_NOTE = {
  walker: { ru: "Опора: идея из руководства Уокера.", en: "Basis: an idea from Walker’s guide." },
  vsm7: { ru: "Шаг метода VSM7 (Ламбертц); у Уокера — только связанное понятие.", en: "A VSM7 method step (Lambertz); Walker covers only the underlying concept." },
};
export const VIDEO = {
  url: "https://www.youtube.com/watch?v=5sZvayZhsT0",
  site: "https://intelligente-organisationen.de/viable-system-model-software-vsm7",
  title: { ru: "Видео: VSM7 MVP Walkthrough — Mark Lambertz, около 47 минут, на английском", en: "Video: VSM7 MVP Walkthrough — Mark Lambertz, about 47 minutes, in English" },
};

// parsed = result of parseAppHash(location.hash)
export function cardIdForRoute(parsed) {
  const v = parsed && parsed.view;
  let id = v;
  if (v === "step1") id = "step1." + parsed.step1Subpage;
  else if (v === "step2") id = "step2." + parsed.step2Subpage;
  else if (v === "step3") id = "step3." + parsed.step3Subpage;
  else if (v === "step5") id = "step5." + parsed.step5System;
  else if (v === "step6") id = "step6." + parsed.step6Subpage;
  else if (v === "step7") id = "step7." + parsed.step7Substep;
  return CARD_BY_ID[id] ? id : "generic";
}

export const SEARCH_INDEX = buildIndex(CARDS, GLOSSARY);
