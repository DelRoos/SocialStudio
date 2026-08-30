# Samples SocialStudio

Projets prêts-à-l'emploi pour tester le parcours **création de projet → brief → rendu vidéo**.

Chaque dossier contient :
- **`description.yaml`** — brief marketing complet (pitch, personas, features, USP, preuves sociales, CTA, vocabulaire…)
- **`design-system.yaml`** — palette, typographies, tokens, motion, composants
- **`logo.svg`** — logo à uploader à l'étape 1

Ces YAML respectent le contrat de sortie des prompts dans [`lib/prompts.ts`](../../lib/prompts.ts) et sont parsés directement par [`lib/yaml-parser.ts`](../../lib/yaml-parser.ts).

## Comment les utiliser

1. Ouvre **http://localhost:3001/projects/new**
2. **Étape 1 — Identité + logo**
   - Nom du projet : `Deutsch Exam` (ou `Alter Ego`)
   - Drop le fichier `logo.svg` correspondant
3. **Étape 2 — Description**
   - Bascule sur `Coller texte`
   - Copie tout le contenu de `description.yaml`, colle-le
   - Clique **Analyser** → tous les champs se remplissent dans le tab Brand
4. **Étape 3 — Design system**
   - Idem avec `design-system.yaml`
5. **Étape 4 — Réseaux sociaux** — sélectionne les réseaux et handles
6. **Étape 5 — Assets** — optionnel, drop des screenshots/mockups
7. **Créer le projet** → page projet + navigation « Nouveau brief »

## Samples inclus

### [`deutsch-exam/`](./deutsch-exam/)

Prépa d'examens d'allemand (Goethe, TELC, ÖSD) pour étudiants francophones.

- **Ton** : positif, direct, chaleureux, jeune (style Duolingo)
- **Palette** : jaune Goethe `#FFCC00` + dark `#231F0F`, ombres bubbly solides
- **Typo** : Montserrat display + Inter body
- **Motion** : bubbly 3D, offset Y 4px sur hover
- **20+ champs description** remplis : 3 personas, 7 features, 4 USP, 5 preuves sociales, 4 objections, 5 phrases signatures

### [`alter-ego/`](./alter-ego/)

Plateforme de personas IA pour tests consommateurs.

- **Ton** : sophistiqué, précis, innovant, sobre (style Linear / Superhuman)
- **Palette** : violet `#8B5CF6` + neutrals subtils, ombres soft
- **Typo** : Inter partout, sans display séparée
- **Motion** : minimaliste, 120ms ease-out, aucun bounce
- **Contraste** avec Deutsch Exam : autre secteur (B2B tech vs éducation), autre esthétique (sobre vs bubbly), autre géographie (US/EU vs Afrique francophone)

## Créer d'autres samples

Deux façons :

**1. Manuel** : dupliquer un dossier existant et éditer les YAML.

**2. Via IA** :
- Va sur `/projects/new`, copie le prompt de l'étape 2 (Description)
- Colle-le dans Cursor/Claude/ChatGPT avec ton README ou pitch en contexte
- L'IA sort un YAML strict conforme au schéma
- Sauvegarde-le dans `docs/samples/<nom-projet>/description.yaml`
- Idem pour le design system

Le format YAML est stable — tu peux versionner les samples dans git sans crainte de dérive de schéma.
