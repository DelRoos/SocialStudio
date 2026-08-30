// Convertit un script annoté (BriefStep3 art oratoire) en prompt Gemini TTS.
//
// Gemini TTS n'utilise PAS SSML. Il utilise :
// - Un préfixe de style en langue naturelle : "Say calmly and warmly: ..."
// - Des tags inline audio : [pause], [pause long], [whispers], [excited], [sighs], etc.
// - Les MOTS EN MAJUSCULES pour l'emphase forte
// - La ponctuation pour l'intonation (?/./!/,)
// - Pas de contrôle ms-précis des pauses, pas d'IPA phonétique officiel
//
// Notre markup source (art oratoire) :
// - [0.3s] pause chronométrée → [pause] (ou [pause long] si > 0.7s)
// - **mot** insistance → MOT en majuscules
// - ↗ montée intonation → maintenir "?" en fin de phrase / ajouter prose
// - ↘ descente intonation → maintenir "." ferme
// - Notes de prononciation → ajoutées en préfixe prose ("Prononce X comme Y")

import type { BriefStep3 } from "@/lib/fixtures/briefs";

export interface TTSConversionResult {
  styledPrompt: string;       // prompt final envoyé à Gemini
  warnings: string[];         // annotations qui n'ont pas pu être fidèlement transcrites
  originalLength: number;
  processedLength: number;
}

export function convertArtOratoireToGeminiPrompt(step3: BriefStep3): TTSConversionResult {
  const warnings: string[] = [];
  let text = step3.annotatedText.trim();
  const originalLength = text.length;

  // ─── 1. Pauses [0.3s] / [1.2s] → [pause] / [pause long] ───────────
  //      Gemini ne supporte pas les durées précises.
  let hasPreciseTiming = false;
  text = text.replace(/\[(\d+(?:\.\d+)?)\s*s\]/gi, (_m, sec) => {
    const s = parseFloat(sec);
    hasPreciseTiming = true;
    if (s <= 0.4) return "[pause short]";
    if (s <= 1.0) return "[pause]";
    return "[pause long]";
  });
  if (hasPreciseTiming) {
    warnings.push("Pauses ms-précises converties en [pause short|pause|pause long] (Gemini ne supporte pas les durées exactes)");
  }

  // ─── 2. **mot** ou *mot* → MOT (emphase forte via majuscules) ─────
  //      Attention : capter seulement les emphases entourées d'espaces / ponctuation
  let hasEmphasis = false;
  text = text.replace(/\*\*([^*\n]+?)\*\*/g, (_m, word) => {
    hasEmphasis = true;
    return word.toUpperCase();
  });
  // Emphase simple *mot* (moins commune mais possible)
  text = text.replace(/(^|[\s,.;:!?'"«»(])\*([^*\n]+?)\*(?=$|[\s,.;:!?'"«»)])/g, (_m, pre, word) => {
    hasEmphasis = true;
    return `${pre}${word.toUpperCase()}`;
  });

  // ─── 3. ↗ montée / ↘ descente → maintenir ponctuation + retirer les flèches ─
  //      Si la phrase se termine par ↗ sans ? → on ajoute ? pour signaler la montée
  //      Si ↘ → on garantit un . final
  let hasIntonation = false;
  text = text.replace(/([^\s?!.,;:])\s*↗\s*/g, (_m, prev) => {
    hasIntonation = true;
    return `${prev}? `;
  });
  text = text.replace(/([^\s?!.,;:])\s*↘\s*/g, (_m, prev) => {
    hasIntonation = true;
    return `${prev}. `;
  });
  // Retire les flèches qui traînent (déjà collées à de la ponctuation)
  text = text.replace(/\s*[↗↘]\s*/g, " ");

  // Nettoyage : double espaces, espaces avant ponctuation FR
  text = text.replace(/\s+/g, " ").replace(/\s+([,.;:!?])/g, "$1").trim();

  // ─── 4. Style prefix depuis deliveryTips + WPM ─────────────────────
  // Note : Gemini TTS a tendance à générer un peu lent par défaut. Les prompts
  // "natural" ou "engaging" sont interprétés très posément. On monte d'un cran
  // pour compenser (WPM 155 = "brisk" au lieu de "natural").
  const stylePrefixParts: string[] = [];

  if (step3.targetWpm) {
    if (step3.targetWpm >= 180) stylePrefixParts.push("at a very fast, urgent pace (do not slow down)");
    else if (step3.targetWpm >= 160) stylePrefixParts.push("at a fast, energetic pace");
    else if (step3.targetWpm >= 140) stylePrefixParts.push("at a brisk, engaging pace (slightly faster than a news anchor)");
    else if (step3.targetWpm >= 120) stylePrefixParts.push("at a natural conversational pace");
    else stylePrefixParts.push("slowly and deliberately");
  } else {
    // Sans WPM cible → défaut punchy pour éviter la lenteur naturelle de Gemini
    stylePrefixParts.push("at a brisk, engaging pace");
  }
  // Reprend les 2-3 premiers delivery tips comme guide de délivrance
  const topTips = (step3.deliveryTips ?? []).slice(0, 3).map((t) => t.trim()).filter(Boolean);
  if (topTips.length > 0) {
    stylePrefixParts.push(...topTips);
  }

  const stylePrefix =
    stylePrefixParts.length > 0
      ? `Read the following aloud ${stylePrefixParts.join(", ")}. Honor the inline audio tags ([pause short], [pause], [pause long]) and stress WORDS IN CAPS. Keep momentum — do not add extra pauses beyond the tags. `
      : `Read the following at a brisk, engaging pace. Honor the inline audio tags and stress WORDS IN CAPS. `;

  // ─── 5. Suffixe prononciation (si notes) ───────────────────────────
  const pronNotes = step3.pronunciationNotes ?? [];
  let pronPrefix = "";
  if (pronNotes.length > 0) {
    pronPrefix =
      "Pronunciation guide (apply these when you encounter the words): " +
      pronNotes.map((n) => `« ${n.word} » = ${n.note}`).join(" ; ") +
      ". ";
    // Note : Gemini ne garantit pas l'application. On documente.
    warnings.push(`${pronNotes.length} note(s) de prononciation transmises en prose (Gemini n'a pas d'IPA officiel — fiabilité ~80-90%)`);
  }

  const styledPrompt = `${stylePrefix}${pronPrefix}\n\n${text}`;

  if (hasIntonation) {
    warnings.push("Flèches d'intonation ↗↘ traduites via la ponctuation (?/.), pas de contrôle de pitch précis");
  }
  if (hasEmphasis) {
    warnings.push("Emphase **mot** transcrite en MAJUSCULES (Gemini stresse les mots en caps)");
  }

  return {
    styledPrompt,
    warnings,
    originalLength,
    processedLength: styledPrompt.length,
  };
}
