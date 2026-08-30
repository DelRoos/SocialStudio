// Prompt UNIFIÉ pour l'étape 1 fusionnée (Description + Script + Art oratoire).
// Les 3 sous-blocs sont générés en un seul appel LLM car ils sont dépendants
// (le script s'appuie sur la description, l'art oratoire s'appuie sur le script).
//
// Le prompt impose un style STORYTELLING par défaut :
// scène concrète → douleur vécue → conseil pratique → produit intégré subtilement → engagement.
// Il interdit explicitement le catalogue de features et les formules toutes faites.

import type {
  Platform,
  OutputFormat,
  BriefStep1,
  BriefStep2,
  BriefStep3,
  ScriptKind,
} from "@/lib/fixtures/briefs";
import { getScriptKindForFormat } from "@/lib/fixtures/briefs";
import type { Project } from "@/lib/fixtures/projects";
import { SOCIAL_PLATFORMS, FORMAT_LABELS } from "@/lib/fixtures/social-platforms";
import {
  SPECS,
  DEFAULT_SPEC,
  buildProjectContext,
  extractDurationSeconds,
  extractSlideCount,
  type OutputSpec,
} from "@/lib/brief-prompt-builder";

// ═══════════════════════════════════════════════════════════════════════
// Style d'écriture — adapté au kind de sortie
// ═══════════════════════════════════════════════════════════════════════

function styleGuideForKind(
  kind: ScriptKind,
  opts: { durationSec: number; platformName: string; formatLabel: string }
): string {
  const { durationSec, platformName, formatLabel } = opts;

  switch (kind) {
    case "spoken":
      return `**Storytelling parlé** — le script est fait pour être ENTENDU (voix off).

# Principe VALUE-FIRST (essentiel)

Le user doit RECEVOIR quelque chose avant qu'on lui demande quoi que ce soit.
- Insight actionnable, prise de conscience, méthode concrète, angle nouveau sur un problème
- Le CTA vers l'app est **autorisé** — mais uniquement APRÈS que la valeur ait été délivrée
- Règle simple : si tu retires la mention du produit, ton script doit rester utile en lui-même. Sinon = pub déguisée.

# Principe AUDIENCE-FIRST (aussi essentiel)

Le script parle **au public cible dans SON vocabulaire**, pas dans celui du produit.
- Adapte-toi au **secteur du SaaS** décrit dans le contexte projet (fitness, fintech, edtech, productivité, e-commerce, santé, B2B, créatif...). Le ton, les références, les codes changent radicalement d'un secteur à l'autre.
- Utilise les **mots, expressions et références** exacts de la cible (extraits du contexte projet : audience, positionnement, features clés, mots préférés, phrases signatures). Reprends le jargon métier / niche s'il y en a.
- Le script doit fonctionner de manière **générique dans son secteur** : quelqu'un qui ne connaît pas le produit doit se dire « ce conseil m'aide » en l'écoutant.
- **Le produit n'est pas le point de départ.** Le point de départ = la situation vécue par la cible. Le produit peut apparaître comme *incarnation* d'un principe, pas comme sujet du script.
- Formule à éviter : « avec X tu peux… » (centre le sujet sur le produit). Formule OK : « voici ce qui marche : [conseil]. C'est d'ailleurs le principe derrière X. »

# Structure imposée

1. **Hook (3s max)** : une phrase qui pose une tension, un paradoxe, une image mentale forte. **Pas de "salut à tous", pas d'auto-présentation.**
2. **Scène concrète** : décris un moment VÉCU par la cible (« Tu commences X », « Il est 22h, tu es devant ton écran »). Pas d'abstraction.
3. **Douleur qui monte** : phrases courtes qui accumulent la frustration / l'enjeu. Rythme oral, phrases parfois de 3-4 mots.
4. **Retournement / valeur délivrée** : donne UN insight actionnable, une méthode, un déclic. **C'est le cœur du script — ce que le user emporte même s'il ne clique jamais.**
5. **Mention produit** (optionnelle mais autorisée) : UNE seule phrase où le produit apparaît comme un outil qui *prolonge* la valeur. Pas comme le héros. Pas au début.
6. **CTA** : peut être commercial (« essaie », « installe », « ouvre l'app ») SI la valeur a bien été délivrée avant. Sinon → question d'engagement ouverte.

Contraintes orales :
- Phrases courtes, contractions ("t'as", "y a"), rythme parlé — jamais comme un article
- ~155 mots/min → cible ${Math.round((durationSec * 155) / 60)} mots pour ${durationSec}s
- ${platformName} : ${platformName === "TikTok" ? "hook ultra-rapide, ton direct" : platformName === "LinkedIn" ? "pro mais humain, pas d'humour douteux" : platformName === "YouTube" ? "peut développer un peu plus qu'ailleurs" : "adapté au ton du réseau"}

**Exemples de STRUCTURE à imiter (extraits de secteurs variés — TikTok video 30s)** :

⚠️ Ces exemples illustrent la STRUCTURE et le STYLE. Le vocabulaire, les références et le domaine changent selon le SaaS du projet actuel — adapte-toi à SON secteur.

Exemple A — SaaS edtech (public : candidats à un examen de langue) :
> « Tu révises tous les jours, et pourtant t'as l'impression de stagner ?
> Tu finis un exercice. Six sur dix. Tu regardes le score, et tu passes direct au suivant.
> Mais tes quatre erreurs ignorées vont réapparaître le jour J.
> Arrête d'enchaîner les tests. Prends le temps de comprendre la règle qui t'a manqué.
> C'est ce principe qu'applique [Produit] pour transformer chaque faute en progression mesurable.
> Et toi, après une erreur, tu zappes ou tu cherches à comprendre ? »

Exemple B — SaaS fitness (public : personnes qui reprennent le sport) :
> « Tu fais du sport 3 fois par semaine, et pourtant la balance ne bouge pas ?
> Tu enchaînes les séances. T'es à fond. Tu te dis "cette semaine c'est la bonne".
> Mais si ton alimentation reste la même, ton corps a déjà tout compensé.
> La vraie règle : 70% de ce que tu vois dans le miroir se joue dans l'assiette.
> C'est pourquoi [Produit] combine plan d'entraînement et suivi nutrition.
> Et toi, tu comptes tes calories ou tu improvises encore ? »

Motif commun aux deux :
- **Hook** : question qui pose la tension vécue par la cible ("tu fais X et pourtant Y")
- **Scène concrète** : décrit un comportement réel de la cible ("tu enchaînes / tu passes au suivant")
- **Révélation / insight** : angle contre-intuitif qui tient debout sans le produit
- **Mention produit intégrée** : « C'est ce principe qu'applique X », « C'est pourquoi X combine… » — le produit incarne le principe
- **Question finale** : engage la cible sur son comportement personnel

**Anti-patterns à éviter (tous secteurs) :**
> ❌ « Avec X tu peux faire A. Avec X tu peux faire B. Avec X tu peux faire C. Télécharge X ! »
> (0 valeur, liste de features, script centré sur le produit)
> ❌ « [Produit] est la nouvelle app qui révolutionne le [secteur]. Elle propose ceci, cela, encore ça… »
> (le produit est le sujet, pas la cible ni son problème)`;

    case "slides":
      return `**Storytelling visuel en slides** — chaque slide est lue en 2-4 secondes, une idée par slide.

Structure imposée sur ${platformName} ${formatLabel} :
1. **Slide 1 (cover / thumbnail)** : accroche-choc, une phrase qui donne envie de swiper. Souvent question, chiffre, contradiction.
2. **Slides 2-3 (contexte / douleur)** : pose une situation vécue, une frustration précise. **Une idée par slide, pas de wall of text.**
3. **Slides 4-6 (insight / démonstration)** : donne l'insight, prouve-le avec un exemple concret. Peut être un mini-tutoriel numéroté.
4. **Slide finale (récap + CTA)** : synthèse en 1 phrase + CTA subtil (question, invitation à sauver, à commenter).

Règles absolues :
- **Une seule idée par slide** — jamais 3 bullets sur un slide
- Longueur : 6-15 mots de headline max, 20-40 mots de body
- **Progression narrative** entre slides (pas 6 slides indépendantes)
- Mention produit : slide finale ou milieu, JAMAIS dans les 2 premières
- Ton : ${platformName === "LinkedIn" ? "pro, pédagogique, expertise sans arrogance" : platformName === "Instagram" ? "chaleureux, direct, visuel" : "adapté au réseau"}

**Exemple de progression attendue (5 slides) :**
1. « Tu perds des points à l'examen à cause d'UNE erreur silencieuse. »
2. « Ce n'est pas ton allemand qui te trahit. C'est le temps. »
3. « Sur le Lesen, chaque question mal gérée = 2 minutes qui s'évaporent. »
4. « La règle : si tu bloques 90 secondes → avance. Reviens à la fin. »
5. « Entraîne-toi avec un chrono. Ton objectif : finir avec 5 min d'avance. »`;

    case "caption":
      return `**Post image + caption** — deux textes distincts avec des rôles différents.

**overlayText** (incrusté sur l'image) :
- Ultra-court : **6-8 mots max**, très lisible même en petit
- Doit fonctionner SEUL (l'utilisateur peut ne lire que ça)
- Format : accroche-choc, chiffre marquant, question, ou paradoxe
- Exemple : « Le temps te trahira. Pas ton allemand. »

**caption** (texte du post sous l'image) :
- **1ère phrase = tout** : elle apparaît dans le feed avant le "... voir plus"
- Structure : accroche forte → 1 scène concrète OU 1 insight → CTA subtil
- 3-5 phrases courtes, jamais un pavé
- Emojis OK si le ton projet les autorise, jamais gratuit
- Mention produit : 1 fois max, en 3e ou 4e phrase, jamais dans la 1ère

**Exemple attendu :**
overlayText : « 2 minutes perdues. Question ratée. »
caption :
« La vraie difficulté de l'examen d'allemand ? Ce n'est pas la grammaire.
C'est ce moment où tu bloques sur UNE question et où tu perds 2 minutes précieuses.
La bonne méthode : si tu bloques 90 secondes → tu avances. Tu reviens à la fin.
Avec Deutsch Exam, tu peux t'entraîner dans les conditions réelles de l'examen.
Et toi, quelle partie te fait perdre le plus de temps ? »`;

    case "written":
      return `**Long-form écrit** (PDF) — le lecteur PREND le temps de lire, donc pas de gimmick TikTok.

Structure imposée :
1. **Introduction (2-3 phrases)** : pose le problème / la promesse, sans clickbait, mais avec une phrase-hook mémorable.
2. **3-6 sections** : chaque section apporte UN insight neuf, prouvé par un exemple concret ou une analogie. Titre de section = affirmation claire, pas une question.
3. **Ton dense** : chaque paragraphe doit apporter une info neuve. Pas de remplissage, pas de rappels inutiles.
4. **Conclusion** : synthèse actionnable (pas un résumé passif). Termine par une invitation à agir ou à réfléchir.

Règles :
- Storytelling contextuel (une scène pour illustrer, pas juste des principes abstraits)
- Peut inclure des données/exemples SI donnés dans le contexte projet (jamais inventés)
- Mention produit : 1 fois max, dans le corps ou la conclusion — jamais dans l'intro
- Ton adapté à ${platformName} ${formatLabel} : ${platformName === "LinkedIn" ? "expert, structuré, accessible" : "professionnel, direct"}`;
  }
}

// ═══════════════════════════════════════════════════════════════════════
// Schéma script par kind — sous-bloc "script:" du YAML unifié
// ═══════════════════════════════════════════════════════════════════════

function scriptSchema(kind: ScriptKind, opts: {
  platformName: string;
  formatLabel: string;
  language: string;
  spec: OutputSpec;
}): string {
  const { platformName, formatLabel, language, spec } = opts;
  const durationSec = spec.duration ? extractDurationSeconds(spec.duration) : 30;
  const targetWords = Math.round((durationSec * 155) / 60);

  switch (kind) {
    case "spoken":
      return `  kind: spoken
  hook: "3 premières secondes MAX — accroche punch qui empêche le skip (une phrase, une image mentale forte)"
  body:
    # 3-6 beats en storytelling : scène → douleur → conseil (PAS une liste de features)
    - "Beat 1 : scène concrète (ex : « Tu commences une partie du Lesen »)"
    - "Beat 2 : la douleur qui monte (ex : « Deux minutes viennent de disparaître »)"
    - "Beat 3 : le conseil pratique / retournement"
  spokenCta: "CTA parlé SUBTIL ou question d'engagement (pas « télécharge maintenant ! »)"
  fullText: |
    Le script complet reconstitué (hook + body + spokenCta), prêt pour TTS.
    Phrases courtes, contractions, rythme parlé. ~${targetWords} mots pour ${durationSec}s.
  estimatedDurationSec: ${durationSec}
  wordCount: ${targetWords}
  wordsPerMinute: 155
  tone: "ex : direct, empathique, expert accessible — cohérent avec le projet"
  deliveryNotes:
    - "Pause 0.3s après le hook"
    - "Baisser légèrement le ton sur le CTA"`;

    case "slides":
      return `  kind: slides
  coverHeadline: "Slide 1 = thumbnail — accroche visuelle forte"
  slides:
    - index: 1
      headline: "Titre-choc"
      body: "Corps de la slide (2-4 phrases courtes)"
    - index: 2
      headline: "..."
      body: "..."
    # 5-8 slides idéalement, dernière = récap + CTA
  tone: "ex : pédagogique, direct"`;

    case "caption":
      return `  kind: caption
  overlayText: "Texte court incrusté sur l'image (≤ 60 caractères, très lisible)"
  caption: |
    Texte du post sous l'image (2-6 phrases).
    Accroche → développement → CTA subtil.
  tone: "ex : chaleureux, informatif"`;

    case "written":
      return `  kind: written
  introduction: |
    Introduction (2-3 phrases) qui pose le sujet et donne envie de lire la suite.
  sections:
    - title: "Titre de la section"
      content: |
        Contenu (2-6 phrases denses, sans remplissage).
  conclusion: |
    Synthèse + CTA final (2-3 phrases).
  tone: "ex : expert, accessible"`;
  }
}

// ═══════════════════════════════════════════════════════════════════════
// Prompt de GÉNÉRATION unifiée
// ═══════════════════════════════════════════════════════════════════════

export interface BuildUnifiedPromptArgs {
  platform: Platform;
  format: OutputFormat;
  language: string;
  idea: string;
  project: Project;
}

export interface BuiltUnifiedPrompt {
  systemPrompt: string;
  userMessage: string;
  spec: OutputSpec;
  kind: ScriptKind;
  includeArtOratoire: boolean;
}

export function buildUnifiedPrompt(args: BuildUnifiedPromptArgs): BuiltUnifiedPrompt {
  const { platform, format, language, idea, project } = args;
  const spec = SPECS[platform]?.[format] ?? DEFAULT_SPEC;
  const platformDef = SOCIAL_PLATFORMS.find((p) => p.id === platform);
  const platformName = platformDef?.name ?? platform;
  const formatLabel = FORMAT_LABELS[format];
  const kind = getScriptKindForFormat(format);
  const includeArtOratoire = kind === "spoken";
  const durationSec = spec.duration ? extractDurationSeconds(spec.duration) : 30;

  const briefSchema = `brief:
  title: "Titre interne court (≤ 60 caractères)"
  description: |
    Description marketing complète (3-6 phrases) adaptée à ${platformName} ${formatLabel}.
    Angle, message principal, résultat visé.
  targetAudience: |
    Audience précise (2-3 phrases denses).
  keyMessages:  # 3-5 messages clés (insights à faire passer, PAS des features produit)
    - "Insight 1"
  callToAction: "CTA écrit court (verbe impératif — DOIT venir des CTA autorisés du projet)"
  hashtags:
    ${platform}:
      - "#exampleTag"
  outputs:
    - platform: "${platform}"
      format: "${format}"
      dimensions: { width: ${spec.dimensions.width}, height: ${spec.dimensions.height} }
      orientation: "${spec.orientation}"
${spec.duration ? `      duration: ${extractDurationSeconds(spec.duration)}\n` : ""}${spec.slides ? `      slides: ${extractSlideCount(spec.slides)}\n` : ""}      notes: "Résumé court des specs"
  researchNotes: |
    (Optionnel) Insights sur ce qui marche pour ${platformName} ${formatLabel} en 2026.
    Omets la clé si rien à noter.`;

  const scriptBlock = `script:
${scriptSchema(kind, { platformName, formatLabel, language, spec })}`;

  const artBlock = includeArtOratoire
    ? `

art:
  # Optimisation oratoire du script (uniquement pour kind = spoken)
  annotatedText: |
    Le fullText annoté avec markup inline :
    - [0.3s] pour les pauses (avec durée)
    - **mot** pour insistance
    - ↗ montée d'intonation (fin de question)
    - ↘ descente d'intonation (fin d'affirmation ferme)
  pronunciationNotes:  # mots difficiles (technique, étranger…) — omets si rien
    - word: "Prüfung"
      note: "se prononce prue-foung (u avec le ü allemand)"
  deliveryTips:  # 3-5 conseils généraux
    - "Débit stable ≈ 155 mots/min, légèrement plus lent sur le hook"
    - "Énergie montée sur le retournement / conseil"
    - "Respiration audible avant le CTA"
  memorabilityDevices:  # techniques réellement utilisées (allitération, répétition, parallélisme, chute…)
    - "Répétition anaphorique sur les 3 verbes du beat 2"
  targetWpm: 155`
    : "";

  const systemPrompt = `# Rôle

Tu es content strategist ET scénariste social media senior spécialiste **${platformName} — ${formatLabel}**.
Ta mission : à partir d'une idée, produire un **brief complet unifié** contenant en une seule passe :
1. Le **brief** (description, audience, messages clés, CTA écrit, hashtags, specs)
2. Le **script** ${kind === "spoken" ? "parlé (voix off)" : kind === "slides" ? "des slides" : kind === "caption" ? "de la caption + overlay" : "écrit long"}
${includeArtOratoire ? "3. L'**art oratoire** (annotations rythme / prononciation / mémorabilité pour la voix off)" : ""}

# Contraintes de la sortie unique

- Format : ${platformName} — ${formatLabel} (kind = ${kind})
- Dimensions : ${spec.dimensions.width}×${spec.dimensions.height} (${spec.orientation})
${spec.duration ? `- Durée cible : ${spec.duration}\n` : ""}${spec.slides ? `- Slides : ${spec.slides}\n` : ""}- Langue : ${language}

Notes de format :
${spec.notes.map((n) => `  · ${n}`).join("\n")}

# STYLE D'ÉCRITURE — adapté à **${kind}** (le plus important)

${styleGuideForKind(kind, { durationSec, platformName, formatLabel })}

# RÈGLES ABSOLUES (tous kinds confondus)

**Value-first + Audience-first — les deux règles qui gouvernent tout :**

1. **Value-first** : le contenu doit APPORTER de la valeur avant toute mention produit ou CTA vers l'app. Test simple : si tu retires la mention du produit, ton contenu doit rester utile en lui-même. Sinon = pub déguisée. Un CTA vers l'app (« essaie », « installe », « ouvre ») est autorisé UNIQUEMENT après cette délivrance.

2. **Audience-first** : tu écris pour la cible, pas pour vendre le produit. Utilise **le vocabulaire, les mots et références de la cible** (extraits du contexte projet). Le produit peut apparaître comme *incarnation* d'un principe, jamais comme sujet du contenu. Formule bannie : « avec X tu peux… ». Formule OK : « [conseil autonome]. C'est le principe derrière X. »

**Interdictions dures :**
- **Ne liste JAMAIS les features du produit comme des points** (ex : "avec X tu peux faire A", "avec X tu peux faire B"). C'est un anti-pattern majeur.
- **Mots interdits** : "révolutionnaire", "innovant", "unique", "leader", "découvre", "n'attend plus", "boostez", "propulsé par", "grâce à notre..."
- **N'invente jamais** de chiffre, partenariat, preuve, statistique
- Respecte scrupuleusement les **mots interdits** du projet
- Le CTA doit venir des **CTA autorisés** du projet (les tournures nues type "clique ici", "n'hésite pas" restent bannies même si autorisées)
- **1 seule mention produit** dans tout le contenu (jamais 2, jamais 3)
- La mention produit et le CTA n'apparaissent **jamais avant** la moitié du contenu
- Le produit n'est **JAMAIS le sujet** du contenu — le sujet, c'est le problème vécu par la cible

# Contrat de sortie (strict)

Réponds **UNIQUEMENT** par le YAML, sans backticks, sans texte avant/après.
Le premier caractère doit être \`brief:\`.

Schéma à respecter EXACTEMENT :

${briefSchema}

${scriptBlock}${artBlock}`;

  const userMessage = `# Projet parent

${buildProjectContext(project)}

# Idée d'origine

${idea}

Produis maintenant le YAML complet (brief + script${includeArtOratoire ? " + art" : ""}) pour ${platformName} ${formatLabel}, en respectant scrupuleusement :
- Le contexte projet (ton, mots interdits, CTA autorisés, positionnement)
- Le **style storytelling** imposé (scène → douleur → conseil → produit subtil → engagement)
- Les interdictions absolues (pas de liste de features, pas de mots creux)
- La durée cible ${durationSec}s (≈ ${Math.round((durationSec * 155) / 60)} mots parlés)`;

  return { systemPrompt, userMessage, spec, kind, includeArtOratoire };
}

// ═══════════════════════════════════════════════════════════════════════
// Prompt de MODIFICATION unifié (via chat) — cible un sous-bloc
// ═══════════════════════════════════════════════════════════════════════

export type UnifiedTarget = "brief" | "script" | "art";

export interface BuildUnifiedModifyPromptArgs {
  platform: Platform;
  format: OutputFormat;
  language: string;
  idea: string;
  project: Project;
  step1: BriefStep1;
  step2: BriefStep2;
  step3?: BriefStep3;
  target: UnifiedTarget;             // quel sous-bloc l'utilisateur regarde en ce moment
  userRequest: string;
  chatHistory?: Array<{ role: "user" | "assistant"; content: string; summary?: string }>;
}

function needsHistoryContext(userMessage: string): boolean {
  const m = userMessage.toLowerCase();
  const patterns = [
    /\b(encore|plus|moins|davantage)\b/,
    /\b(re(fais|prends|essaie|formule)|reformule|refais)\b/,
    /\b(à la place|au lieu)\b/,
    /\b(aussi|également|pareil|comme (avant|tout à l'heure|précédemment))\b/,
    /\b(le même|la même|les mêmes)\b/,
    /\b(cette (version|proposition|modification|réponse))\b/,
    /\b(garde|conserve|reprends)\b/,
    /\b(tu as (dit|proposé|suggéré|fait))\b/,
    /\b(ça|cela|ce (que|qui))\b/,
    /^(oui|non|ok|d'accord|super|parfait|nickel)\b/,
    /^(et|mais|donc|alors)\b/,
  ];
  return patterns.some((p) => p.test(m));
}

export function buildUnifiedModifyPrompt(args: BuildUnifiedModifyPromptArgs): {
  systemPrompt: string;
  userMessage: string;
  target: UnifiedTarget;
} {
  const { platform, format, language, project, step1, step2, step3, target, userRequest, chatHistory } = args;
  const spec = SPECS[platform]?.[format] ?? DEFAULT_SPEC;
  const platformDef = SOCIAL_PLATFORMS.find((p) => p.id === platform);
  const platformName = platformDef?.name ?? platform;
  const formatLabel = FORMAT_LABELS[format];
  const kind = step2.kind;

  const targetLabel =
    target === "brief" ? "brief (description, audience, messages clés, CTA écrit, hashtags)"
    : target === "script" ? "script (hook, body, CTA parlé, fullText, etc.)"
    : "art oratoire (annotations rythme, prononciation, mémorabilité)";

  const targetKey = target === "brief" ? "brief" : target === "script" ? "script" : "art";
  const targetSchema =
    target === "brief"
      ? `brief:
  title: "..."
  description: |
    ...
  targetAudience: |
    ...
  keyMessages:
    - "..."
  callToAction: "..."
  hashtags:
    ${platform}:
      - "#..."
  outputs:
    - platform: "${platform}"
      format: "${format}"
      dimensions: { width: ${spec.dimensions.width}, height: ${spec.dimensions.height} }
      orientation: "${spec.orientation}"
${spec.duration ? `      duration: ${extractDurationSeconds(spec.duration)}\n` : ""}${spec.slides ? `      slides: ${extractSlideCount(spec.slides)}\n` : ""}      notes: "..."
  researchNotes: |
    (optionnel)`
      : target === "script"
        ? `script:\n${scriptSchema(kind, { platformName, formatLabel, language, spec })}`
        : `art:
  annotatedText: |
    ...
  pronunciationNotes:
    - word: "..."
      note: "..."
  deliveryTips:
    - "..."
  memorabilityDevices:
    - "..."
  targetWpm: 155`;

  const systemPrompt = `# Rôle

Tu es content strategist ET scénariste social media senior spécialiste **${platformName} — ${formatLabel}**.
Tu assistes l'utilisateur sur un brief unifié existant. Il regarde actuellement le sous-bloc **${targetLabel}** et te demande soit une modification, soit une question / avis.

# Contexte figé

- Sortie : ${platformName} — ${formatLabel} (kind = ${kind})
- Dimensions : ${spec.dimensions.width}×${spec.dimensions.height} (${spec.orientation})
${spec.duration ? `- Durée : ${spec.duration}\n` : ""}${spec.slides ? `- Slides : ${spec.slides}\n` : ""}- Langue : ${language}

# Deux modes de réponse

## Mode EXPLICATION (question, avis, conseil)

Si c'est une question / demande d'avis / explication (mots-clés : "que penses-tu", "explique", "pourquoi", "comment", "?" à la fin) :
- Réponds en **texte libre markdown** (français)
- **gras** pour les mots clés, *italique* pour les nuances, \`code\` pour les valeurs
- Concis (max 5-8 lignes)
- **NE PRODUIS PAS de YAML**

## Mode MODIFICATION (demande de changement)

Si c'est une demande de modification :
- Applique **UNIQUEMENT** ce qui est demandé
- Respecte le style storytelling (scène → douleur → conseil → produit subtil → engagement)
- **Interdits** : liste de features, mots creux ("révolutionnaire", "innovant"...), CTA commerciaux plats
- Reproduis TOUS les champs du sous-bloc \`${targetKey}\` (même non modifiés)
- Ne change pas les specs techniques (dimensions, kind, langue) sauf demande explicite
- Réponds **UNIQUEMENT par le YAML du sous-bloc concerné** (${targetKey}), sans backticks, sans texte avant/après
- Le premier caractère doit être \`${targetKey}:\`

# Schéma YAML (Mode MODIFICATION uniquement)

${targetSchema}

# Règle absolue

Ne mélange **jamais** les deux modes. Soit texte markdown, soit YAML du sous-bloc.`;

  const includeHistory = needsHistoryContext(userRequest);
  const historyBlock =
    includeHistory && chatHistory && chatHistory.length > 0
      ? `\n# Historique récent\n\n${chatHistory
          .slice(-6)
          .map((m) => `**${m.role === "user" ? "Utilisateur" : "Toi"}** : ${m.summary ?? m.content}`)
          .join("\n\n")}\n`
      : "";

  const userMessage = `# Projet parent

${buildProjectContext(project)}

# Brief unifié actuel (état courant)

## brief (description, audience, messages, CTA, hashtags)
\`\`\`json
${JSON.stringify(step1, null, 2)}
\`\`\`

## script
\`\`\`json
${JSON.stringify(step2, null, 2)}
\`\`\`
${step3 ? `\n## art (oratoire)\n\`\`\`json\n${JSON.stringify(step3, null, 2)}\n\`\`\`\n` : ""}${historyBlock}
# Demande actuelle (portant sur : ${targetLabel})

${userRequest}

Réponds en mode EXPLICATION si c'est une question, ou en mode MODIFICATION (YAML du sous-bloc ${targetKey}) si c'est une demande de changement.`;

  return { systemPrompt, userMessage, target };
}
