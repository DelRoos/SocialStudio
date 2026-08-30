// Construit dynamiquement le prompt de l'Étape 1 (idée → description brief)
// en fonction de la sortie unique choisie (1 plateforme × 1 format).
//
// Le prompt ne contient QUE les specs pertinentes pour cette combo,
// pas le catalogue de toutes les plateformes.

import type { Platform, OutputFormat } from "@/lib/fixtures/briefs";
import type { Project } from "@/lib/fixtures/projects";
import { SOCIAL_PLATFORMS, FORMAT_LABELS } from "@/lib/fixtures/social-platforms";

// ═══════════════════════════════════════════════════════════════════════
// Specs par combo plateforme × format (données 2026)
// ═══════════════════════════════════════════════════════════════════════

export interface OutputSpec {
  dimensions: { width: number; height: number };
  orientation: "portrait" | "landscape" | "square";
  duration?: string;      // ex "15-60s idéal, 30s optimal"
  slides?: string;        // ex "3-10 slides"
  notes: string[];        // conseils spécifiques
  hashtagRule: string;
}

export const SPECS: Partial<Record<Platform, Partial<Record<OutputFormat, OutputSpec>>>> = {
  tiktok: {
    video: {
      dimensions: { width: 1080, height: 1920 },
      orientation: "portrait",
      duration: "15-60s idéal (30s optimal pour la complétion)",
      notes: [
        "Hook fort dans les 3 premières secondes (sinon skip)",
        "Sous-titres burnt-in obligatoires (85% mute)",
        "Safe zone : haut 12% (barre notif), bas 20% (UI TikTok)",
        "Musique tendance recommandée (algo boost)",
      ],
      hashtagRule: "3-5 hashtags : 1-2 trending + 2-3 niche",
    },
    image: {
      dimensions: { width: 1080, height: 1920 },
      orientation: "portrait",
      notes: ["Texte lisible, safe zones haut/bas", "Contraste fort"],
      hashtagRule: "3-5 hashtags",
    },
  },
  instagram: {
    reel: {
      dimensions: { width: 1080, height: 1920 },
      orientation: "portrait",
      duration: "15-90s (30-60s sweet spot)",
      notes: [
        "Hook visuel dans les 2 premières secondes",
        "Sous-titres burnt-in recommandés",
        "Cover Reel soignée (thumbnail 1080×1350)",
      ],
      hashtagRule: "5-10 hashtags mix broad + niche",
    },
    carousel: {
      dimensions: { width: 1080, height: 1350 },
      orientation: "portrait",
      slides: "3-10 slides (5-7 sweet spot)",
      notes: [
        "Slide 1 = accroche visuelle forte (thumbnail)",
        "Dernière slide = CTA + logo",
        "Cohérence visuelle entre slides (même palette/typo)",
      ],
      hashtagRule: "5-10 hashtags mix broad + niche",
    },
    story: {
      dimensions: { width: 1080, height: 1920 },
      orientation: "portrait",
      duration: "≤ 15s par écran",
      notes: [
        "Sticker sondage / question / lien recommandé",
        "Safe zone haut 250px (UI story)",
      ],
      hashtagRule: "1-2 hashtags dans un sticker",
    },
    image: {
      dimensions: { width: 1080, height: 1350 },
      orientation: "portrait",
      notes: ["Format portrait 4:5 (occupe plus de feed que 1:1)"],
      hashtagRule: "5-10 hashtags dans la 1re ligne du caption",
    },
  },
  linkedin: {
    video: {
      dimensions: { width: 1080, height: 1080 },
      orientation: "square",
      duration: "30s-3min (1-2min sweet spot pro)",
      notes: [
        "Sous-titres burnt-in (85% mute au bureau)",
        "Format carré ou 16:9 acceptable",
        "Ton pro mais humain",
      ],
      hashtagRule: "3-5 hashtags pro (#leadership, #edtech…)",
    },
    carousel: {
      dimensions: { width: 1080, height: 1350 },
      orientation: "portrait",
      slides: "5-10 slides",
      notes: [
        "Slide 1 = titre-choc + preview du contenu",
        "1 idée par slide (pas de wall of text)",
        "Dernière slide = récap + CTA",
      ],
      hashtagRule: "3-5 hashtags pro",
    },
    slide: {
      dimensions: { width: 1080, height: 1350 },
      orientation: "portrait",
      slides: "5-10 slides",
      notes: ["Structure : Titre / Contexte / Insight / CTA"],
      hashtagRule: "3-5 hashtags pro",
    },
    image: {
      dimensions: { width: 1200, height: 627 },
      orientation: "landscape",
      notes: ["Format 1.91:1 optimal pour feed LinkedIn"],
      hashtagRule: "3-5 hashtags pro",
    },
  },
  youtube: {
    video: {
      dimensions: { width: 1920, height: 1080 },
      orientation: "landscape",
      duration: "8-15min pour long-form, 30-60s pour Shorts",
      notes: [
        "Thumbnail custom obligatoire",
        "Hook dans les 15 premières secondes",
        "Chapitres si > 5min",
      ],
      hashtagRule: "3-5 hashtags SEO + tags dans la description",
    },
    reel: {
      dimensions: { width: 1080, height: 1920 },
      orientation: "portrait",
      duration: "≤ 60s (Shorts)",
      notes: ["Format Short vertical", "Hook 2s max"],
      hashtagRule: "#Shorts + 2-3 hashtags niche",
    },
  },
  facebook: {
    video: {
      dimensions: { width: 1080, height: 1080 },
      orientation: "square",
      duration: "15-60s optimal",
      notes: ["Sous-titres burnt-in", "Format carré recommandé pour mobile feed"],
      hashtagRule: "2-3 hashtags maximum",
    },
    image: {
      dimensions: { width: 1200, height: 630 },
      orientation: "landscape",
      notes: ["Éviter texte > 20% de l'image (ancienne règle FB)"],
      hashtagRule: "2-3 hashtags maximum",
    },
    story: {
      dimensions: { width: 1080, height: 1920 },
      orientation: "portrait",
      duration: "≤ 20s",
      notes: ["Format vertical", "Interactif (sondage/question)"],
      hashtagRule: "1 hashtag max",
    },
  },
  whatsapp: {
    image: {
      dimensions: { width: 1080, height: 1920 },
      orientation: "portrait",
      notes: ["Format Status", "Texte lisible en petit", "Impact visuel immédiat"],
      hashtagRule: "0-1 hashtag",
    },
    story: {
      dimensions: { width: 1080, height: 1920 },
      orientation: "portrait",
      duration: "≤ 30s",
      notes: ["Format Status vertical"],
      hashtagRule: "0-1 hashtag",
    },
    video: {
      dimensions: { width: 1080, height: 1920 },
      orientation: "portrait",
      duration: "≤ 30s (Status)",
      notes: ["Vertical", "Sous-titres si audio"],
      hashtagRule: "0-1 hashtag",
    },
  },
  x: {
    video: {
      dimensions: { width: 1280, height: 720 },
      orientation: "landscape",
      duration: "≤ 2min 20s (140s)",
      notes: ["Punchline courte", "Sous-titres recommandés"],
      hashtagRule: "1-2 hashtags max (X n'aime pas les hashtags)",
    },
    image: {
      dimensions: { width: 1200, height: 675 },
      orientation: "landscape",
      notes: ["Ratio 16:9 recommandé", "Texte court dans le tweet"],
      hashtagRule: "1-2 hashtags max",
    },
  },
};

export const DEFAULT_SPEC: OutputSpec = {
  dimensions: { width: 1080, height: 1080 },
  orientation: "square",
  notes: ["Format standard"],
  hashtagRule: "3-5 hashtags pertinents",
};

// ═══════════════════════════════════════════════════════════════════════
// Prompt builder
// ═══════════════════════════════════════════════════════════════════════

export interface BuildPromptArgs {
  platform: Platform;
  format: OutputFormat;
  language: string;
  idea: string;
  project: Project;
}

export interface BuiltPrompt {
  systemPrompt: string;
  userMessage: string;
  spec: OutputSpec;
}

export function buildAdaptedPrompt(args: BuildPromptArgs): BuiltPrompt {
  const { platform, format, language, idea, project } = args;
  const spec = SPECS[platform]?.[format] ?? DEFAULT_SPEC;
  const platformDef = SOCIAL_PLATFORMS.find((p) => p.id === platform);
  const platformName = platformDef?.name ?? platform;
  const formatLabel = FORMAT_LABELS[format];

  const systemPrompt = `# Rôle

Tu es content strategist social media senior spécialiste **${platformName}**, expert du format ${formatLabel}. Ta mission : produire directement le YAML final du brief pour UNE SEULE sortie.

# Sortie unique à produire

Format cible : **${platformName} — ${formatLabel}**

Specs à respecter :
- Dimensions : ${spec.dimensions.width}×${spec.dimensions.height} (${spec.orientation})
${spec.duration ? `- Durée : ${spec.duration}\n` : ""}${spec.slides ? `- Slides : ${spec.slides}\n` : ""}- Notes :
${spec.notes.map((n) => `  · ${n}`).join("\n")}

Hashtags : ${spec.hashtagRule}

# Contrat de sortie (strict)

Réponds **UNIQUEMENT** par le YAML, sans backticks, sans texte avant/après.
Le premier caractère doit être \`title:\`.

Schéma :

title: "Titre interne court (≤ 60 caractères)"

description: |
  Description marketing complète (3-6 phrases) adaptée à ${platformName} ${formatLabel}.
  Angle, message principal, résultat visé.

targetAudience: |
  Audience précise (2-3 phrases denses).

keyMessages:  # 3-5 messages clés
  - "Message 1"

callToAction: "CTA (verbe impératif, DOIT venir des CTA autorisés du projet)"

language: "${language}"

hashtags:
  ${platform}:
    - "#exampleTag"

outputs:  # UNE SEULE entrée (pas d'autre plateforme, pas d'autre format)
  - platform: "${platform}"
    format: "${format}"
    dimensions: { width: ${spec.dimensions.width}, height: ${spec.dimensions.height} }
    orientation: "${spec.orientation}"
${spec.duration ? `    duration: ${extractDurationSeconds(spec.duration)}\n` : ""}${spec.slides ? `    slides: ${extractSlideCount(spec.slides)}\n` : ""}    notes: "Résumé court des specs"

researchNotes: |
  (Optionnel) Insights sur ce qui marche pour ${platformName} ${formatLabel} en 2026.
  Omets la clé si rien à noter.

# Règles absolues

- N'invente aucun chiffre, partenariat, preuve
- Interdits : mots creux ("révolutionnaire", "innovant", "unique", "leader")
- Respect scrupuleux du ton et des mots interdits du projet parent
- Le CTA doit venir des CTA autorisés listés dans le contexte projet`;

  const userMessage = `# Projet parent

${buildProjectContext(project)}

# Idée

${idea}

Produis maintenant le YAML complet pour cette sortie unique (${platformName} ${formatLabel}) en respectant scrupuleusement le contexte du projet.`;

  return { systemPrompt, userMessage, spec };
}

// ═══════════════════════════════════════════════════════════════════════
// Helpers
// ═══════════════════════════════════════════════════════════════════════

export function buildProjectContext(project: Project): string {
  const lines: string[] = [];
  lines.push(`Nom : ${project.name}`);
  if (project.description) lines.push(`Description : ${project.description}`);
  if (project.brandTone) lines.push(`Ton : ${project.brandTone}`);
  const desc = project.parsedDescription;
  if (desc?.pitch) lines.push(`Pitch : ${desc.pitch}`);
  if (desc?.positioning) lines.push(`Positionnement : ${desc.positioning}`);
  if (desc?.targetAudience) lines.push(`Audience : ${desc.targetAudience}`);
  if (desc?.preferredCTAs?.length) lines.push(`CTA autorisés : ${desc.preferredCTAs.join(" | ")}`);
  if (desc?.wordsToUse?.length) lines.push(`Mots préférés : ${desc.wordsToUse.join(", ")}`);
  if (desc?.wordsToAvoid?.length) lines.push(`Mots INTERDITS : ${desc.wordsToAvoid.join(", ")}`);
  if (desc?.signaturePhrases?.length)
    lines.push(`Phrases signatures : ${desc.signaturePhrases.map((s) => `« ${s} »`).join(" ")}`);
  if (desc?.keyFeatures?.length) lines.push(`Features clés : ${desc.keyFeatures.slice(0, 5).join(" | ")}`);
  if (desc?.uniqueSellingPoints?.length) lines.push(`USP : ${desc.uniqueSellingPoints.slice(0, 5).join(" | ")}`);
  return lines.join("\n");
}

// Extrait la 1re valeur numérique en secondes d'une chaîne comme "15-60s idéal (30s optimal)" → 30
export function extractDurationSeconds(s: string): number {
  const optimal = s.match(/(\d+)s\s*optimal/i);
  if (optimal) return parseInt(optimal[1], 10);
  const range = s.match(/(\d+)-(\d+)s/);
  if (range) return Math.round((parseInt(range[1], 10) + parseInt(range[2], 10)) / 2);
  const single = s.match(/(\d+)s/);
  if (single) return parseInt(single[1], 10);
  return 30;
}

export function extractSlideCount(s: string): number {
  const sweet = s.match(/(\d+)-(\d+)\s+sweet\s+spot/i);
  if (sweet) return Math.round((parseInt(sweet[1], 10) + parseInt(sweet[2], 10)) / 2);
  const range = s.match(/(\d+)-(\d+)/);
  if (range) return Math.round((parseInt(range[1], 10) + parseInt(range[2], 10)) / 2);
  return 6;
}

// ═══════════════════════════════════════════════════════════════════════
// Prompt de MODIFICATION via chat — met à jour un brief existant
// ═══════════════════════════════════════════════════════════════════════

export interface ModifyPromptArgs {
  platform: Platform;
  format: OutputFormat;
  language: string;
  idea: string;
  project: Project;
  currentBrief: unknown;          // le step1 actuel sérialisé
  userRequest: string;             // la demande de modification
  chatHistory?: Array<{ role: "user" | "assistant"; content: string; summary?: string }>;
}

// Détecte si la demande fait référence au contexte conversationnel précédent.
// Si oui → on injecte les derniers messages. Sinon → on garde l'appel simple.
export function needsHistoryContext(userMessage: string): boolean {
  const m = userMessage.toLowerCase();
  // Mots/expressions qui indiquent une référence à un tour précédent
  const patterns = [
    /\b(encore|plus|moins|davantage)\b/,
    /\b(re(fais|prends|essaie|formule)|reformule|refais)\b/,
    /\b(à la place|au lieu)\b/,
    /\b(aussi|également|pareil|comme (avant|tout à l'heure|précédemment))\b/,
    /\b(le même|la même|les mêmes)\b/,
    /\b(cette (idée|version|proposition|modification|réponse))\b/,
    /\b(garde|conserve|reprends)\b/,
    /\b(tu as (dit|proposé|suggéré|fait))\b/,
    /\b(ça|cela|ce (que|qui))\b/,
    /^(oui|non|ok|d'accord|super|parfait|nickel)\b/,
    /^(et|mais|donc|alors)\b/,
  ];
  return patterns.some((p) => p.test(m));
}

export function buildModifyPrompt(args: ModifyPromptArgs): BuiltPrompt {
  const { platform, format, language, idea, project, currentBrief, userRequest, chatHistory } = args;
  const spec = SPECS[platform]?.[format] ?? DEFAULT_SPEC;
  const platformDef = SOCIAL_PLATFORMS.find((p) => p.id === platform);
  const platformName = platformDef?.name ?? platform;
  const formatLabel = FORMAT_LABELS[format];

  const systemPrompt = `# Rôle

Tu es content strategist senior spécialiste **${platformName} ${formatLabel}**. Tu assistes l'utilisateur sur un brief existant, soit en le modifiant, soit en répondant à ses questions.

# Contexte figé (à respecter)

- Sortie unique : ${platformName} ${formatLabel}
- Dimensions : ${spec.dimensions.width}×${spec.dimensions.height} (${spec.orientation})
${spec.duration ? `- Durée : ${spec.duration}\n` : ""}${spec.slides ? `- Slides : ${spec.slides}\n` : ""}- Langue : ${language}

# Deux modes de réponse (choisis intelligemment selon le message)

## Mode EXPLICATION (question, avis, conseil)

Si l'utilisateur pose une question, demande ton avis, un conseil, une comparaison, une explication (mots-clés fréquents : "que penses-tu", "explique", "pourquoi", "combien", "est-ce que", "comment", "?" à la fin) :

- Réponds en **texte libre en markdown** (français)
- Utilise **gras** pour les mots clés, *italique* pour les nuances, \`code\` pour les chiffres/valeurs
- Utilise des listes \`- \` quand c'est pertinent
- Réponds concis (max 5-8 lignes sauf demande explicite d'analyse)
- **NE PRODUIS PAS de YAML** dans ce mode

## Mode MODIFICATION (demande de changement concret)

Si l'utilisateur demande une modification (mots-clés : "raccourcis", "change", "remplace", "ajoute", "retire", "reformule", "rends plus X", "mets à jour", "modifie") :

- Applique **UNIQUEMENT** ce qui est demandé
- Respecte les contraintes du projet (mots interdits, ton, CTA autorisés)
- Reproduis TOUS les champs du YAML (même non modifiés)
- Ne modifie pas les specs techniques (dimensions, format, plateforme, langue) sauf demande explicite
- Réponds **UNIQUEMENT par le YAML complet**, sans backticks, sans texte avant/après
- Le premier caractère doit être \`title:\`

# Schéma YAML (Mode MODIFICATION uniquement)

title: "..."
description: |
  ...
targetAudience: |
  ...
keyMessages:
  - "..."
callToAction: "..."
language: "${language}"
hashtags:
  ${platform}:
    - "#..."
outputs:
  - platform: "${platform}"
    format: "${format}"
    dimensions: { width: ${spec.dimensions.width}, height: ${spec.dimensions.height} }
    orientation: "${spec.orientation}"
${spec.duration ? `    duration: ${extractDurationSeconds(spec.duration)}\n` : ""}${spec.slides ? `    slides: ${extractSlideCount(spec.slides)}\n` : ""}    notes: "..."
researchNotes: |
  (Optionnel — omets la clé si vide)

# Règle absolue

Ne mélange **jamais** les deux modes dans une seule réponse. Soit tu réponds en texte markdown, soit tu produis le YAML complet — jamais les deux.`;

  // Inclure l'historique conversationnel UNIQUEMENT si la demande y fait référence
  const includeHistory = needsHistoryContext(userRequest);
  const historyBlock =
    includeHistory && chatHistory && chatHistory.length > 0
      ? `\n# Historique récent de la conversation\n\n${chatHistory
          .slice(-6)
          .map((m) => `**${m.role === "user" ? "Utilisateur" : "Toi"}** : ${m.summary ?? m.content}`)
          .join("\n\n")}\n`
      : "";

  const userMessage = `# Projet parent

${buildProjectContext(project)}

# Idée d'origine

${idea}

# Brief actuel (JSON)

\`\`\`json
${JSON.stringify(currentBrief, null, 2)}
\`\`\`
${historyBlock}
# Demande actuelle

${userRequest}

Réponds en mode EXPLICATION (texte markdown) si c'est une question, ou en mode MODIFICATION (YAML complet) si c'est une demande de changement.`;

  return { systemPrompt, userMessage, spec };
}
