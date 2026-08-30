# Design system vidéo — Deutsch Exam

> Source de vérité pour la conception, la génération et la validation de toutes les vidéos Deutsch Exam produites en HTML, CSS et JavaScript.

| Propriété | Valeur |
|---|---|
| Marque | Deutsch Exam |
| Canaux principaux | TikTok, Reels et Shorts |
| Format maître | Vertical 9:16, 1080 × 1920 px |
| Source visuelle | Design system de l'application mobile |
| Version | 1.0 |
| Date | 22 août 2026 |
| Statut | Contraintes obligatoires de production |
| Propriétaire recommandé | Design Lead / Content Lead |

## 1. Objet du document

Ce document garantit que chaque vidéo générée :

- est immédiatement reconnaissable comme un contenu Deutsch Exam ;
- respecte les couleurs, typographies, formes et comportements de l'application ;
- reste lisible dans l'interface TikTok ;
- fonctionne sans dépendance visuelle improvisée ;
- peut être produite de manière déterministe par un moteur HTML/CSS/JS ;
- conserve un niveau de qualité professionnel à grande échelle ;
- applique le ton direct et cru défini dans la ligne éditoriale ;
- reste pédagogiquement exacte et accessible.

Les termes **DOIT**, **NE DOIT PAS**, **DEVRAIT** et **PEUT** expriment le niveau de contrainte :

- **DOIT / NE DOIT PAS** : règle bloquante ;
- **DEVRAIT** : règle attendue, dérogation documentée ;
- **PEUT** : option autorisée.

## 2. Sources canoniques

Le design des vidéos dérive des fichiers de l'application suivants :

- **Couleurs :** deutsch_exam_mobile/lib/core/theme/app_colors.dart ;
- **Typographie :** deutsch_exam_mobile/lib/core/theme/app_typography.dart ;
- **Tailles et espacements :** deutsch_exam_mobile/lib/core/theme/app_sizes.dart ;
- **Rayons :** deutsch_exam_mobile/lib/core/theme/app_radius.dart ;
- **Ombres :** deutsch_exam_mobile/lib/core/theme/app_shadows.dart ;
- **Durées et courbes :** deutsch_exam_mobile/lib/core/theme/app_durations.dart ;
- **Thème global :** deutsch_exam_mobile/lib/core/theme/app_theme.dart ;
- **Composants :** deutsch_exam_mobile/lib/shared/widgets/ ;
- **Polices :** deutsch_exam_mobile/assets/fonts/ ;
- **Logos :** deutsch_exam_mobile/assets/images/.

En cas de contradiction, le code de l'application est prioritaire pour l'identité de marque. Le présent document reste prioritaire pour les adaptations propres à la vidéo : taille des textes, zones sûres, rythme, sous-titres et export.

## 3. Principes visuels

### 3.1 Signature

La signature visuelle Deutsch Exam repose sur six éléments :

1. jaune énergique associé à un brun-noir très contrasté ;
2. titres massifs en Montserrat ;
3. corps de texte net en Inter ;
4. cartes généreusement arrondies ;
5. bordures franches et ombres solides sans flou pour l'effet 3D bubbly ;
6. couleurs sémantiques utilisées pour expliquer, corriger et valider.

### 3.2 Impression recherchée

La vidéo doit paraître :

- directe ;
- nette ;
- énergique ;
- pédagogique ;
- moderne ;
- ludique sans être enfantine ;
- professionnelle sans ressembler à une publicité institutionnelle.

### 3.3 Hiérarchie de perception

Chaque scène DOIT être comprise dans cet ordre :

1. verdict, question ou défi ;
2. élément allemand concerné ;
3. erreur, preuve ou transformation ;
4. explication ;
5. action suivante.

Une scène qui oblige à chercher l'information principale est invalide.

## 4. Format maître et canevas

### 4.1 Spécifications d'export

| Propriété | Valeur obligatoire |
|---|---|
| Orientation | Verticale |
| Ratio | 9:16 |
| Résolution | 1080 × 1920 px |
| Fréquence | 30 fps par défaut ; 60 fps seulement si le mouvement le justifie |
| Format vidéo | MP4 H.264 |
| Espace colorimétrique | sRGB / Rec.709 |
| Audio | AAC, 48 kHz |
| Pixels | Carrés |
| Arrière-plan | Toujours défini, jamais transparent |

Le rendu DOIT être net à 1080 × 1920. Une version de travail plus petite peut être utilisée pour la prévisualisation, mais jamais comme fichier publié.

### 4.2 Système de coordonnées

Le moteur DOIT utiliser un plan fixe de 1080 × 1920 px :

- origine en haut à gauche ;
- axe X de 0 à 1080 ;
- axe Y de 0 à 1920 ;
- débordement masqué ;
- aucune barre de défilement ;
- aucun redimensionnement dépendant de la fenêtre du navigateur pendant le rendu.

## 5. Zones sûres

### 5.1 Zone critique obligatoire

Pour protéger le contenu des éléments d'interface TikTok, toute information indispensable DOIT rester dans le rectangle suivant :

| Bord | Réserve |
|---|---:|
| Haut | 160 px |
| Droite | 216 px |
| Bas | 360 px |
| Gauche | 72 px |

La zone critique résultante va de **X 72 à 864** et de **Y 160 à 1560**.

Cette réserve est volontairement conservatrice. Elle protège le contenu contre la barre supérieure, la colonne d'actions, la légende, les boutons et les recadrages. Comme les interfaces des plateformes évoluent, un gabarit de zone sûre actualisé DOIT être superposé lors du contrôle final.

### 5.2 Sous-zones

- **Accroche :** Y 180 à 600 ;
- **contenu principal :** Y 500 à 1180 ;
- **explication :** Y 980 à 1320 ;
- **sous-titres :** Y 1160 à 1450 ;
- **CTA :** Y 1360 à 1540 ;
- **rail droit interdit au contenu critique :** X 864 à 1080 ;
- **zone basse interdite au contenu critique :** Y 1560 à 1920.

Le décor PEUT déborder dans les zones réservées. Le texte, les réponses, les scores, les mots corrigés, le logo principal et le CTA NE DOIVENT PAS y être placés.

### 5.3 Couverture et miniature

La couverture DOIT rester compréhensible après recadrage :

- titre limité à trois à six mots ;
- titre centré dans une largeur maximale de 760 px ;
- aucun mot important sur les 120 px latéraux ;
- visage, téléphone ou phrase principale centré ;
- badge de série facultatif ;
- logo discret ;
- aucun CTA de publication sur la couverture.

## 6. Palette de couleurs

### 6.1 Couleurs fondamentales

| Token vidéo | Hex | Rôle |
|---|---|---|
| primary | #FFCC00 | marque, énergie, accent, CTA |
| primary-hover | #E6B800 | état enfoncé ou nuance |
| primary-shadow | #CCA300 | ombre 3D jaune |
| dark | #231F0F | texte principal, fond sombre |
| dark-surface | #2C2818 | carte ou fond sombre secondaire |
| white | #FFFFFF | surface, texte sur fond sombre |
| body-background | #F8F9FA | fond général clair |
| app-background | #FDFDFB | fond chaud très clair |
| neutral-surface | #F7F7F7 | surface secondaire |
| neutral-border | #E5E5E5 | bordure et séparation |

### 6.2 Couleurs sémantiques

| Token vidéo | Hex | Rôle |
|---|---|---|
| success | #58CC02 | bonne réponse, progression |
| success-shadow | #46A302 | ombre 3D verte |
| danger | #FF4B4B | erreur, verdict faux |
| danger-shadow | #D93434 | ombre 3D rouge |
| info | #1CB0F6 | information, audio, Hören |
| info-shadow | #1899D6 | ombre 3D bleue |
| warning | #F97316 | temps faible, attention |
| warning-shadow | #D96218 | ombre 3D orange |

### 6.3 Couleurs des modules

| Module | Couleur | Fond clair recommandé |
|---|---|---|
| Lesen | #8B5CF6 | violet à 10 % |
| Hören | #1CB0F6 | bleu à 10 % |
| Sprachbausteine | #0D9488 | teal à 10 % |
| Schreiben | #58CC02 | vert à 10 % |
| Sprechen | #F97316 | orange à 10 % |

### 6.4 Couleurs des genres

| Genre | Texte | Fond | Bordure |
|---|---|---|---|
| der | #3B82F6 | #EFF6FF | #DBEAFE |
| die | #EF4444 | #FEF2F2 | #FEE2E2 |
| das | #22C55E | #F0FDF4 | #DCFCE7 |

### 6.5 Règles d'usage

- le jaune primary DOIT rester l'accent de marque dominant ;
- danger signale uniquement une erreur réelle, jamais un simple décor ;
- success signale uniquement une correction ou une réussite ;
- une scène NE DOIT PAS utiliser plus d'une couleur de module dominante ;
- une scène DEVRAIT utiliser au maximum trois couleurs chromatiques, hors neutres ;
- le texte principal utilise dark sur fond clair et white sur fond sombre ;
- le texte dark est obligatoire sur le jaune ;
- pour la vidéo, le texte dark est recommandé sur le vert success afin de préserver la lisibilité après compression ;
- aucune couleur extérieure à la palette ne peut être ajoutée sans validation du Design Lead ;
- les dégradés décoratifs NE DOIVENT PAS remplacer les aplats caractéristiques de l'application.

## 7. Typographie

### 7.1 Familles autorisées

| Usage | Famille | Graisses disponibles |
|---|---|---|
| Titres, scores, verdicts, boutons | Montserrat | 600, 700, 800, 900 |
| Corps, explications, sous-titres, métadonnées | Inter | 400, 500, 600, 700 |

Les fichiers locaux de l'application DOIVENT être utilisés. Le moteur ne doit pas télécharger une police depuis un CDN pendant le rendu.

Les polices de remplacement sont :

- Montserrat → Arial Black → Arial → sans-serif ;
- Inter → Arial → Helvetica → sans-serif.

Un rendu produit avec une police de remplacement est un rendu de secours et NE DOIT PAS être publié sans validation visuelle.

### 7.2 Échelle vidéo 1080 × 1920

| Style | Police | Graisse | Taille | Interligne | Usage |
|---|---|---:|---:|---:|---|
| Display XXL | Montserrat | 900 | 120 px | 1,00 | verdict de un à trois mots |
| Display XL | Montserrat | 900 | 96 px | 1,05 | accroche principale |
| Heading L | Montserrat | 800 | 76 px | 1,10 | question, transformation |
| Heading M | Montserrat | 700 | 64 px | 1,12 | titre de carte |
| Body L | Inter | 700 | 58 px | 1,20 | réponse ou règle principale |
| Body M | Inter | 600 | 48 px | 1,28 | explication |
| Subtitle | Inter | 700 | 50 à 56 px | 1,20 | sous-titres incrustés |
| UI Label | Inter | 700 | 34 à 40 px | 1,15 | badge, niveau, module |
| Meta | Inter | 600 | 30 à 34 px | 1,20 | chrono, source, contexte |

La taille minimale absolue d'un texte informatif est **34 px**. Une mention juridique ou une source peut descendre à **30 px**, uniquement si elle n'est pas nécessaire à la compréhension immédiate.

### 7.3 Contraintes de composition

- une accroche contient trois à huit mots ;
- une accroche occupe une ou deux lignes maximum ;
- une ligne de titre contient idéalement moins de 22 caractères ;
- un texte explicatif occupe trois lignes maximum par scène ;
- un sous-titre occupe deux lignes maximum ;
- un CTA occupe une ligne, exceptionnellement deux ;
- les capitales sont réservées aux verdicts courts, badges et boutons ;
- les paragraphes entièrement en capitales sont interdits ;
- l'alignement à gauche est le choix par défaut ;
- l'alignement centré est réservé au verdict, au quiz, au score et au CTA ;
- la césure automatique est désactivée ;
- un mot allemand ne doit jamais être coupé ;
- le contraste ne doit jamais dépendre uniquement d'une ombre portée ;
- les italiques synthétiques sont interdits, car les polices de l'application ne fournissent pas de variantes italiques ;
- un mot à souligner utilise la graisse, la couleur, un surlignage ou un encadrement.

### 7.4 Ponctuation et texte allemand

Le moteur DOIT prendre en charge :

- ä, ö, ü et ß ;
- les guillemets et apostrophes français ou anglais selon la langue ;
- les noms allemands avec leur majuscule ;
- la virgule et la ponctuation exactes de l'exemple ;
- les longues chaînes comme Sprachbausteine sans débordement.

Le texte allemand affiché comme exemple DOIT utiliser une graisse au moins égale à 600.

## 8. Grille, espacements et dimensions

### 8.1 Grille

- canevas divisé en 12 colonnes ;
- marge critique gauche de 72 px ;
- marge critique droite de 216 px ;
- gouttière recommandée de 24 px ;
- unité d'espacement vidéo de base : 12 px ;
- tous les espacements DEVRAIENT être des multiples de 12 px.

### 8.2 Échelle d'espacement

| Token | Valeur | Usage |
|---|---:|---|
| space-1 | 12 px | micro-écart |
| space-2 | 24 px | icône/texte, lignes proches |
| space-3 | 36 px | éléments d'un groupe |
| space-4 | 48 px | padding de petite carte |
| space-5 | 64 px | padding standard |
| space-6 | 80 px | séparation de blocs |
| space-8 | 96 px | séparation majeure |
| space-10 | 120 px | respiration de scène |
| space-12 | 144 px | transition structurelle |

### 8.3 Rayons adaptés à la vidéo

Les rayons de l'application sont agrandis proportionnellement au canevas vidéo.

| Token | Valeur vidéo | Origine application | Usage |
|---|---:|---:|---|
| radius-sm | 22 px | 8 px | badge, petit tag |
| radius-md | 32 px | 12 px | réponse, petit contrôle |
| radius-lg | 44 px | 16 px | bouton, input, carte compacte |
| radius-xl | 64 px | 24 px | carte principale |
| radius-xxl | 88 px | 32 px | panneau ou modal |
| radius-full | 999 px | 999 px | pilule, chrono circulaire |

Les coins carrés sont interdits sur les composants principaux, sauf pour un surlignage de texte ou une ligne de correction.

### 8.4 Bordures

| Token | Valeur vidéo | Usage |
|---|---:|---|
| border-thin | 3 px | séparateur non critique |
| border-default | 6 px | carte, réponse, bouton secondaire |
| border-thick | 12 px | accent, état sélectionné |
| border-stroke | 16 px | jauge circulaire |

Une bordure DOIT utiliser une couleur de la palette. Les bordures translucides sur fond complexe sont interdites.

## 9. Ombres et effet bubbly

### 9.1 Signature 3D

L'effet bubbly de l'application est une ombre solide verticale, sans flou :

| Élément | Ombre vidéo |
|---|---|
| Bouton ou carte principale | décalage X 0, Y 12 px, flou 0 |
| Chip ou petit badge interactif | décalage X 0, Y 6 px, flou 0 |
| Carte blanche | bordure neutral-border + ombre Y 6 px |

Couleurs d'ombre :

- jaune → primary-shadow ;
- vert → success-shadow ;
- rouge → danger-shadow ;
- bleu → info-shadow ;
- orange → warning-shadow ;
- blanc → neutral-border.

### 9.2 Animation d'enfoncement

Lorsqu'un bouton ou une réponse est activé :

1. l'élément descend de 12 px ;
2. l'ombre solide disparaît ;
3. un effet sonore court peut confirmer l'action ;
4. l'élément remonte ou passe à l'état de résultat.

La transition dure 150 ms avec une courbe ease-out.

### 9.3 Ombres interdites

- glow néon non motivé ;
- ombre multicolore ;
- flou lourd derrière chaque texte ;
- ombre noire très opaque sur fond clair ;
- effet verre ou glassmorphism comme style principal ;
- ombre qui rend une lettre moins nette.

Les ombres douces sont réservées aux téléphones, dialogues, panneaux élevés et médias.

## 10. Logos, icônes et médias

### 10.1 Logos autorisés

- **logo_no_bg.png** : icône seule ;
- **logo_with_name.png** : signature complète ;
- **logo.png** : asset d'application à utiliser selon son fond et sa transparence.

Règles :

- conserver les proportions originales ;
- ne jamais étirer, incliner, détourer à nouveau ou recolorer ;
- ne jamais ajouter de contour non prévu ;
- conserver autour du logo un espace libre égal à au moins la moitié de sa hauteur ;
- hauteur recommandée de l'icône : 72 à 96 px ;
- hauteur recommandée du logo complet : 72 à 110 px ;
- le logo n'apparaît pas avant l'accroche ;
- aucun écran d'introduction de logo ;
- le logo complet est recommandé sur la dernière scène ;
- l'icône seule peut servir de signature discrète dans un angle sûr.

### 10.2 Logos des organismes d'examen

Les noms Goethe, TELC, ÖSD, ECL et TestDaF peuvent être cités de manière descriptive. Leurs logos NE DOIVENT être utilisés que si les droits et les règles de marque sont vérifiés. Aucun visuel ne doit suggérer une affiliation ou une certification officielle inexistante.

### 10.3 Icônes

L'application utilise principalement les icônes Lucide.

- utiliser des icônes Lucide ou des pictogrammes construits dans le même style ;
- trait recommandé : 4 à 6 px sur le canevas 1080 px ;
- extrémités et angles arrondis ;
- taille minimale : 48 px ;
- une icône accompagne un sens, elle ne remplace pas un mot allemand critique ;
- les emojis ne remplacent pas les icônes d'interface ;
- ne pas mélanger icônes pleines, 3D et outline dans une même vidéo.

### 10.4 Captures de l'application

- utiliser une capture réelle et à jour ;
- masquer toute donnée personnelle ;
- ne jamais déformer l'interface ;
- placer la capture dans un cadre mobile simple ou une carte ;
- éviter une capture plein écran illisible ;
- zoomer sur une seule fonction ;
- conserver une marge minimale de 48 px autour du téléphone ;
- ne pas simuler un résultat que l'application ne produit pas ;
- ne pas modifier les scores ou corrections à des fins publicitaires.

### 10.5 Images, vidéos et visages

- résolution source suffisante pour le zoom final ;
- aucun média étiré ;
- recadrage centré sur l'action ou l'expression ;
- droits d'utilisation documentés ;
- diversité internationale des profils ;
- aucun arrière-plan chargé derrière un texte long ;
- un voile dark peut être ajouté sur une image pour garantir la lisibilité ;
- les copies d'apprenants et commentaires doivent être anonymisés ou autorisés.

## 11. Composants vidéo obligatoires

Chaque composant doit être implémenté une seule fois dans la bibliothèque du moteur, puis paramétré. Il est interdit de recréer manuellement son style à chaque vidéo.

### 11.1 Carte de contenu

Anatomie :

- fond white ou fond clair sémantique ;
- rayon radius-xl de 64 px ;
- bordure border-default de 6 px ;
- padding de 48 à 64 px ;
- titre Montserrat ;
- corps Inter ;
- ombre bubbly neutre facultative.

Contraintes :

- une carte principale par scène ;
- deux cartes secondaires maximum ;
- largeur maximale dans la zone critique ;
- aucun texte à moins de 36 px du bord ;
- pas de carte transparente sur une image chargée.

### 11.2 Badge de verdict

Valeurs autorisées : **FAUX**, **CORRECT**, **HORS SUJET**, **TROP FAIBLE**, **PIÈGE**, **B1**, **B2**.

- forme pilule ou petit rectangle radius-md ;
- label Inter 700 en capitales ;
- danger pour une erreur ;
- success pour une validation ;
- warning pour un piège ;
- dark ou primary pour un niveau ;
- apparition en 150 à 300 ms ;
- le verdict DOIT être justifié dans la scène suivante.

### 11.3 Badge de module

- fond de la couleur du module à 10 % ;
- texte et icône dans la couleur pleine du module ;
- forme pilule ;
- icône Lucide ;
- label exact : Lesen, Hören, Sprachbausteine, Schreiben ou Sprechen ;
- un seul badge de module dominant par scène.

### 11.4 Réponses de quiz

État initial :

- fond white ;
- texte dark ;
- bordure neutral-border de 6 px ;
- rayon radius-lg ;
- ombre bubbly neutre ;
- lettre A, B ou C dans une pastille.

État sélectionné :

- bordure primary ;
- fond primary à 10 % ;
- translation verticale de 12 px ;
- ombre supprimée.

État correct :

- fond success clair ;
- bordure success ;
- icône de validation ;
- texte dark.

État incorrect :

- fond error-highlight #FEE2E2 ;
- bordure #FCA5A5 ou danger ;
- texte d'erreur #DC2626 ;
- vibration courte avant affichage de la correction.

Les couleurs ne suffisent jamais : ajouter une icône, un label ou une transformation.

### 11.5 Bloc de correction

Le bloc de correction DOIT séparer visuellement :

1. phrase originale ;
2. segment fautif ;
3. correction ;
4. règle en une phrase.

Règles :

- erreur sur fond #FEE2E2, texte #DC2626 ;
- correction sur fond success clair, texte dark ou success foncé ;
- segment remplacé par morphing ou glissement ;
- ne jamais afficher plus de trois erreurs en même temps ;
- si la phrase est longue, zoomer sur le segment utile ;
- conserver la ponctuation et les caractères allemands exacts.

### 11.6 Carte de vocabulaire

Elle reprend le composant de l'application :

- article en capitales ;
- nom en Montserrat 700 ;
- traduction en Inter 500 ou 600 ;
- article, fond et bordure selon der/die/das ;
- bouton audio circulaire blanc ;
- pluriel et exemple affichés dans une seconde étape ;
- animation audio par waveform ou anneau, jamais par emoji.

### 11.7 Chronomètre

- forme circulaire ou barre horizontale ;
- durée visible ;
- progression continue ;
- couleur info ou primary au départ ;
- warning sous 30 % ;
- danger uniquement dans les derniers 10 % ;
- chiffres Montserrat 900 ;
- aucun clignotement rapide ;
- un son discret par seconde seulement sur les trois dernières secondes.

### 11.8 Progression et score

- barre de 16 px minimum dans la vidéo ;
- fond neutral-border ;
- remplissage primary, success ou couleur de module ;
- progression animée sur 600 à 1000 ms ;
- score Montserrat 900 ;
- valeur et libellé visibles, jamais la couleur seule ;
- aucune fausse progression ou faux score utilisateur.

### 11.9 Sous-titres

- Inter 700, 50 à 56 px ;
- deux lignes maximum ;
- 28 à 36 caractères recommandés par ligne ;
- centrés ou alignés à gauche selon la composition ;
- bloc situé entre Y 1160 et 1450 ;
- mots clés colorés, mais phrase majoritairement white ou dark ;
- fond dark à 85–90 % si la scène n'offre pas un contraste constant ;
- radius-md et padding de 18 × 28 px ;
- synchronisation par groupe de sens, pas obligatoirement mot par mot ;
- ponctuation correcte ;
- aucune information nouvelle uniquement dans les sous-titres.

### 11.10 Bouton CTA

Le CTA reprend le bouton bubbly de l'application :

- fond primary ;
- texte dark en Montserrat 700 ;
- capitales possibles pour un CTA de deux à quatre mots ;
- radius-lg de 44 px ;
- padding horizontal de 64 à 80 px ;
- ombre primary-shadow à Y 12 px ;
- largeur adaptée au texte, jamais bord à bord hors zone sûre ;
- un seul CTA par vidéo ;
- animation d'enfoncement facultative ;
- affichage pendant au moins 1,5 seconde.

Les CTA danger et success sont réservés à une signification réelle, pas à la décoration.

### 11.11 Carte commentaire

- reproduire la structure d'un commentaire sans copier inutilement toute l'interface TikTok ;
- avatar anonymisé ou autorisé ;
- nom masqué si nécessaire ;
- texte Inter 600 ;
- fond white, border neutral-border, radius-xl ;
- ombre douce ;
- commentaire limité au passage nécessaire ;
- réponse vidéo clairement différenciée de la citation.

### 11.12 Cadre d'application

- téléphone simplifié, sans marque matérielle obligatoire ;
- capture alignée et non déformée ;
- rayon cohérent avec l'écran ;
- ombre élevée douce ;
- zoom de fonction compris entre 100 % et 160 % ;
- pointeur ou surlignage Deutsch Exam ;
- une seule interaction démontrée à la fois.

## 12. Motion design

### 12.1 Tokens de durée

| Token | Durée | Usage |
|---|---:|---|
| very-fast | 80 ms | micro-réaction, point, anneau |
| fast | 150 ms | pression, surlignage, changement d'état |
| normal | 300 ms | entrée de carte, transition standard |
| wiggle | 500 ms | erreur ou hésitation |
| slow | 600 ms | barre, transformation, annotation |
| very-slow | 1000 ms | score ou jauge circulaire |
| shimmer | 1200 ms | chargement simulé réel |
| pulse-slow | 3000 ms | pulsation d'attente non urgente |

### 12.2 Courbes autorisées

| Token | CSS cubic-bezier | Usage |
|---|---|---|
| standard | 0.4, 0, 0.2, 1 | transition générale |
| bounce-out | 0.175, 0.885, 0.32, 1.275 | validation, carte pop |
| ease-in-out | 0.42, 0, 0.58, 1 | transformation équilibrée |
| ease-out | 0, 0, 0.58, 1 | entrée ou pression |
| ease-in | 0.42, 0, 1, 1 | sortie |

Une courbe différente nécessite une justification. Les animations élastiques excessives sont interdites.

### 12.3 Bibliothèque de mouvements

Mouvements autorisés :

- pop avec légère mise à l'échelle ;
- glissement court horizontal ou vertical ;
- surlignage synchronisé avec la voix ;
- remplacement morphé d'un mot ;
- shake ou wiggle pour une erreur ;
- rebond pour une validation ;
- chute d'un score ;
- remplissage de barre ;
- compte à rebours ;
- waveform ;
- zoom sur une preuve ;
- balayage de carte ou de couleur ;
- confettis modérés pour une réussite réelle.

Chaque mouvement DOIT attirer, hiérarchiser, expliquer, transformer ou confirmer. Un effet purement décoratif qui détourne du texte doit être supprimé.

### 12.4 Contraintes de rythme

- l'accroche démarre à l'image zéro ;
- aucune animation d'introduction de marque ;
- première preuve visible avant trois secondes ;
- changement visuel utile toutes les deux à quatre secondes ;
- trois éléments animés simultanément au maximum ;
- une seule animation dominante à la fois ;
- laisser la correction visible au moins 1,2 seconde ;
- laisser une phrase allemande complexe visible assez longtemps pour être lue ;
- ralentir l'explication après une accroche rapide ;
- terminer sur une image claire permettant éventuellement une boucle.

### 12.5 Sécurité visuelle

- aucun flash supérieur à trois occurrences par seconde ;
- aucune alternance plein écran rouge/blanc rapide ;
- pas de zoom violent répété ;
- pas de vibration continue ;
- pas de mouvement de fond derrière un paragraphe ;
- prévoir une variante avec mouvements réduits pour les formats réutilisés hors vidéo ;
- ne jamais sacrifier la lisibilité pour synchroniser un effet musical.

## 13. Architecture temporelle

### 13.1 Vidéo courte — 15 à 25 secondes

| Temps indicatif | Fonction |
|---:|---|
| 0–2 s | verdict, défi ou erreur |
| 2–6 s | phrase, question ou preuve |
| 6–12 s | participation ou diagnostic |
| 12–19 s | correction et règle |
| 19–25 s | CTA unique |

### 13.2 Vidéo pédagogique — 25 à 45 secondes

| Temps indicatif | Fonction |
|---:|---|
| 0–3 s | problème et enjeu |
| 3–8 s | exemple ou contexte |
| 8–28 s | explication en deux ou trois étapes |
| 28–38 s | transformation ou second exemple |
| 38–45 s | synthèse et CTA |

### 13.3 Démonstration produit — 30 à 60 secondes

1. partir d'un problème réel ;
2. montrer la copie, la réponse ou l'enregistrement ;
3. isoler le défaut ;
4. afficher l'analyse de Deutsch Exam ;
5. montrer la correction ou la seconde tentative ;
6. terminer par une seule action.

### 13.4 Transitions entre scènes

- coupe franche pour maintenir l'énergie ;
- glissement de carte en 300 ms ;
- balayage primary pour un changement de chapitre ;
- morphing lorsque le même texte est corrigé ;
- fondu uniquement pour une transition de contexte ;
- aucune transition 3D générique, rotation de cube ou effet de présentation bureautique.

## 14. Traduction du ton éditorial en design

Le ton direct et cru doit être visible avant même d'être entendu.

### 14.1 Première image

La première image DOIT contenir au moins un de ces éléments :

- verdict : **FAUX**, **NON**, **HORS SUJET**, **TROP FAIBLE** ;
- perte concrète : points, temps, compréhension ou crédibilité ;
- défi : chrono, choix A/B/C ou phrase à corriger ;
- transformation : version faible opposée à version solide.

### 14.2 Mise en scène

- le problème apparaît avant le logo ;
- le verdict utilise Montserrat 900 ;
- l'erreur est localisée visuellement ;
- la critique vise une phrase ou une méthode ;
- la solution reçoit plus de temps d'écran que la provocation ;
- la dernière impression doit être utile, jamais humiliante.

### 14.3 Interdictions

- visage d'apprenant associé à un label humiliant ;
- mot **NUL**, **IDIOT** ou équivalent ;
- fausse chute de score ;
- peur non justifiée ;
- information cachée uniquement pour prolonger artificiellement la vidéo ;
- clickbait sans réponse complète ;
- conflit inventé avec un professeur ou un organisme d'examen.

## 15. Templates normalisés

Tous les templates héritent des mêmes tokens, zones sûres, composants et règles d'export.

| Identifiant | Durée cible | Composants obligatoires | Limite principale |
|---|---:|---|---|
| error_reveal | 15–30 s | verdict, phrase, erreur, correction, règle, CTA | une erreur principale |
| quiz_countdown | 15–25 s | question, options, chrono, résultat, explication | quatre options maximum |
| level_upgrade | 20–35 s | version faible, transformation, version forte | trois niveaux maximum |
| exam_method | 25–45 s | examen, module, étapes, piège, synthèse | trois étapes principales |
| pronunciation | 15–30 s | mot, audio, waveform, répétition | trois mots maximum |
| cloze_challenge | 15–25 s | phrase à trou, options, chrono, règle | un trou principal |
| myth_fact | 20–35 s | affirmation, verdict, preuve, nuance | une affirmation |
| copy_review | 30–50 s | extrait, annotations, critères, reformulation | trois annotations maximum |
| speaking_prompt | 25–45 s | sujet, préparation, chrono, exemple | une consigne |
| app_demo | 30–60 s | problème, capture, analyse, résultat, CTA | une fonction |
| success_story | 30–60 s | contexte, difficulté, action, résultat vérifié | aucune promesse générale |
| comment_reply | 20–40 s | commentaire, diagnostic, correction, CTA | un commentaire |

### 15.1 Invariants

Chaque template DOIT :

- afficher son accroche à l'image zéro ;
- accepter la langue française ou anglaise ;
- préserver les exemples allemands ;
- accepter un niveau et un module facultatifs ;
- produire une couverture ;
- produire une vidéo avec et sans musique ;
- produire des sous-titres ;
- exposer sa durée totale ;
- supporter un seek temporel déterministe ;
- signaler tout texte qui dépasse ;
- refuser un asset manquant.

### 15.2 Limites de contenu

| Champ | Limite |
|---|---|
| Accroche | 3 à 8 mots recommandés, 60 caractères maximum |
| Question | 140 caractères maximum |
| Phrase allemande principale | 160 caractères maximum |
| Option de quiz | 70 caractères maximum |
| Règle | 180 caractères maximum |
| CTA | 70 caractères maximum |
| Badge | 18 caractères maximum |
| Sous-titre | 2 lignes, 36 caractères recommandés par ligne |

Si le contenu dépasse une limite, le moteur NE DOIT PAS réduire automatiquement le texte sous la taille minimale. Il doit refuser le rendu ou demander une version éditoriale plus courte.

## 16. Contraintes HTML, CSS et JavaScript

### 16.1 Structure du document

Le rendu DOIT posséder :

- un élément racine de 1080 × 1920 px ;
- un calque de fond ;
- un calque de décor ;
- un calque de contenu ;
- un calque de sous-titres ;
- un calque de zone sûre disponible en mode debug ;
- un calque de watermark ou de signature ;
- un conteneur de scène avec overflow masqué.

Ordre de profondeur recommandé :

1. fond ;
2. motifs ;
3. médias ;
4. cartes et textes ;
5. annotations ;
6. sous-titres ;
7. debug et guides, exclus de l'export.

### 16.2 Rendu déterministe

Le même contenu, la même version du template et la même configuration DOIVENT produire les mêmes images.

Interdictions :

- dépendance à Date.now pour le scénario ;
- setInterval utilisé comme horloge principale ;
- Math.random sans graine ;
- contenu chargé depuis un réseau pendant le rendu ;
- animation qui dépend de la puissance de la machine ;
- transition déclenchée par un événement utilisateur réel ;
- police ou image distante non versionnée.

Le moteur DOIT exposer :

- un état ready ;
- la durée totale en millisecondes ;
- une fonction seek vers un instant précis ;
- une fonction de validation ;
- la liste des erreurs et avertissements ;
- la version du template et du thème.

### 16.3 Performance

- animer prioritairement transform et opacity ;
- éviter les recalculs de mise en page à chaque frame ;
- précharger et décoder les images ;
- attendre document.fonts.ready ;
- limiter les filtres flous ;
- utiliser Canvas uniquement pour waveform, particules ou effets calculés ;
- conserver le texte important dans le DOM ;
- limiter les particules simultanées ;
- supprimer les éléments invisibles inutiles ;
- tester les keyframes à 0 %, 25 %, 50 %, 75 % et 100 % ;
- aucun frame vide ou incomplet ne peut être exporté.

### 16.4 Assets

- assets locaux ou téléchargés avant le rendu ;
- chemins relatifs versionnés ;
- formats recommandés : SVG, PNG ou WebP pour l'image ; WAV ou MP3 pour l'audio ;
- dimensions connues avant insertion ;
- ratio conservé ;
- erreur bloquante si un fichier manque ;
- aucun contenu encodé depuis une URL temporaire ;
- nom de fichier stable, lisible et sans identifiant secret.

### 16.5 Chargement des polices

Les huit fichiers de police de l'application sont les références :

- Inter Regular 400 ;
- Inter Medium 500 ;
- Inter SemiBold 600 ;
- Inter Bold 700 ;
- Montserrat SemiBold 600 ;
- Montserrat Bold 700 ;
- Montserrat ExtraBold 800 ;
- Montserrat Black 900.

Le rendu DOIT attendre le chargement de toutes les graisses réellement utilisées. Les graisses artificiellement simulées sont interdites.

### 16.6 Mise à l'échelle

Le layout maître reste en 1080 × 1920. Pour une prévisualisation :

- appliquer une transformation uniforme à la racine ;
- conserver le ratio 9:16 ;
- ne pas recalculer les tokens ;
- ne pas utiliser la largeur de l'écran hôte comme source de vérité ;
- ne pas convertir automatiquement un format horizontal.

## 17. Contrat de données d'un épisode

Chaque épisode DOIT être piloté par des données structurées, séparées du template.

~~~yaml
id: fr-goethe-b1-error-001
themeVersion: 1.0
templateVersion: 1.0
language: fr
series: tu-perds-un-point-si
template: error_reveal
exam: Goethe
level: B1
module: Schreiben
durationTargetMs: 24000
hook: Non. Cette phrase est fausse.
prompt: Ich denke dass das eine gute Idee ist.
answer: Ich denke, dass das eine gute Idee ist.
explanation: Une proposition introduite par dass est séparée par une virgule.
cta: Écris une phrase avec dass.
voice:
  enabled: true
  asset: audio/voice/fr-goethe-b1-error-001.wav
music:
  enabled: true
  asset: audio/music/bed-education-01.mp3
subtitles:
  enabled: true
  asset: subtitles/fr-goethe-b1-error-001.srt
cover:
  title: CETTE PHRASE EST FAUSSE
  frameMs: 800
sources:
  - type: grammar
    reference: source-interne-validee
approvals:
  pedagogy: pending
  brand: pending
  legal: not-required
~~~

### 17.1 Champs obligatoires

- id ;
- themeVersion ;
- templateVersion ;
- language ;
- template ;
- durationTargetMs ;
- hook ;
- contenu pédagogique principal ;
- CTA ;
- statut de validation pédagogique ;
- statut de validation de marque.

### 17.2 Identifiants

Format recommandé :

**langue-examen-niveau-template-numéro**

Exemple : **fr-goethe-b1-error-001**.

L'identifiant ne change pas lors d'une correction mineure. Une variante d'accroche reçoit un suffixe, par exemple **-h1**, **-h2** ou **-h3**.

## 18. Audio et voix

### 18.1 Priorité

Ordre de priorité du mixage :

1. voix ;
2. exemple allemand ;
3. effet pédagogique ;
4. musique.

La musique ne doit jamais masquer une consonne, une terminaison ou une explication grammaticale.

### 18.2 Niveaux recommandés

- cible globale : environ -14 à -16 LUFS intégrés ;
- true peak maximal : -1 dBTP ;
- voix stable et centrée ;
- musique abaissée sous la voix ;
- effet sonore plus court que l'action qu'il confirme ;
- silence numérique évité entre les scènes ;
- aucune saturation.

Ces valeurs servent de cible de production. Le contrôle final doit tenir compte du traitement de la plateforme.

### 18.3 Voix

- voix claire, humaine et énergique ;
- débit rapide sur l'accroche, plus posé sur l'explication ;
- prononciation allemande validée ;
- une seule voix principale par vidéo, sauf dialogue justifié ;
- pas de voix artificielle caricaturale ;
- pas d'accent imité pour se moquer ;
- pauses prévues avant une révélation ;
- texte parlé cohérent avec les sous-titres.

### 18.4 Effets sonores

Les effets existants de l'application peuvent servir de signature :

- sfx_tap_click.mp3 ;
- sfx_submit_whoosh.mp3 ;
- sfx_correct_tick.mp3 ;
- sfx_score_low.mp3 ;
- sfx_score_medium.mp3 ;
- sfx_score_good.mp3 ;
- sfx_score_excellent.mp3 ;
- reward_unlock.mp3.

Règles :

- tap pour une sélection ;
- whoosh pour une transition ou un envoi ;
- correct tick pour une validation ;
- score SFX uniquement avec un vrai score ou une évaluation clairement simulée ;
- reward unlock uniquement pour une réussite ;
- pas plus de trois familles d'effets dans une vidéo courte ;
- pas d'effet comique qui ridiculise une erreur.

### 18.5 Musique

- piste licenciée pour l'usage du compte ;
- rythme compatible avec la voix ;
- absence de paroles concurrentes pendant une explication ;
- boucle propre ;
- version sans musique toujours exportable ;
- source et licence enregistrées dans le manifeste.

## 19. Accessibilité et lisibilité

### 19.1 Contraste

- ratio minimal de 4,5:1 pour le texte standard ;
- ratio minimal de 3:1 pour le texte large ;
- contraste vérifié sur chaque frame où le fond change ;
- fond opaque ou voile si une image compromet le contraste ;
- aucune information transmise uniquement par la couleur.

### 19.2 Lecture

- textes clés visibles au moins 1,2 seconde ;
- règle complexe visible au moins 2 secondes ;
- une phrase allemande longue doit être segmentée ;
- pas de texte justifié ;
- pas de ligne excessivement large ;
- pas d'animation continue derrière les sous-titres ;
- sous-titres présents même si la vidéo repose sur la voix ;
- volume non indispensable pour répondre à un quiz, sauf exercice de Hören ou de prononciation explicitement identifié.

### 19.3 Mouvement

- respecter les limites de flash ;
- éviter les motifs stroboscopiques ;
- limiter les déplacements de grande amplitude ;
- arrêter les particules avant l'explication ;
- le mouvement ne doit pas déplacer le point de lecture pendant que le spectateur lit.

### 19.4 Internationalisation

- interfaces et explications dans une langue principale cohérente ;
- exemples allemands conservés ;
- aucune traduction littérale automatique non relue ;
- textes testés en français et en anglais, car leur longueur diffère ;
- aucune taille de police réduite pour faire entrer une traduction trop longue ;
- réécriture éditoriale obligatoire si la localisation déborde ;
- unités, dates et exemples adaptés sans modifier la règle pédagogique.

## 20. Variables CSS de référence

L'implémentation du moteur DEVRAIT exposer au minimum les variables suivantes :

~~~css
:root {
  --video-width: 1080px;
  --video-height: 1920px;

  --safe-top: 160px;
  --safe-right: 216px;
  --safe-bottom: 360px;
  --safe-left: 72px;

  --de-primary: #ffcc00;
  --de-primary-hover: #e6b800;
  --de-primary-shadow: #cca300;
  --de-dark: #231f0f;
  --de-dark-surface: #2c2818;
  --de-white: #ffffff;
  --de-body-bg: #f8f9fa;
  --de-app-bg: #fdfdfb;
  --de-neutral-surface: #f7f7f7;
  --de-neutral-border: #e5e5e5;
  --de-success: #58cc02;
  --de-success-shadow: #46a302;
  --de-danger: #ff4b4b;
  --de-danger-shadow: #d93434;
  --de-info: #1cb0f6;
  --de-info-shadow: #1899d6;
  --de-warning: #f97316;
  --de-warning-shadow: #d96218;

  --module-lesen: #8b5cf6;
  --module-hoeren: #1cb0f6;
  --module-sprachbausteine: #0d9488;
  --module-schreiben: #58cc02;
  --module-sprechen: #f97316;

  --font-display: Montserrat, Arial Black, Arial, sans-serif;
  --font-sans: Inter, Arial, Helvetica, sans-serif;

  --space-1: 12px;
  --space-2: 24px;
  --space-3: 36px;
  --space-4: 48px;
  --space-5: 64px;
  --space-6: 80px;
  --space-8: 96px;

  --radius-sm: 22px;
  --radius-md: 32px;
  --radius-lg: 44px;
  --radius-xl: 64px;
  --radius-xxl: 88px;
  --radius-full: 999px;

  --border-thin: 3px;
  --border-default: 6px;
  --border-thick: 12px;
  --bubbly-y: 12px;
  --bubbly-y-sm: 6px;

  --duration-very-fast: 80ms;
  --duration-fast: 150ms;
  --duration-normal: 300ms;
  --duration-slow: 600ms;
  --duration-very-slow: 1000ms;

  --curve-standard: cubic-bezier(0.4, 0, 0.2, 1);
  --curve-bounce: cubic-bezier(0.175, 0.885, 0.32, 1.275);
  --curve-ease-out: cubic-bezier(0, 0, 0.58, 1);
}

* {
  box-sizing: border-box;
}

html,
body {
  width: var(--video-width);
  height: var(--video-height);
  margin: 0;
  overflow: hidden;
  background: var(--de-body-bg);
}

.video-stage {
  position: relative;
  width: var(--video-width);
  height: var(--video-height);
  overflow: hidden;
  isolation: isolate;
}

.critical-safe-zone {
  position: absolute;
  inset:
    var(--safe-top)
    var(--safe-right)
    var(--safe-bottom)
    var(--safe-left);
}
~~~

Ces variables sont des aliases vidéo. Elles ne remplacent pas les tokens Flutter ; elles en constituent l'adaptation documentée.

## 21. Validation automatisée

Le moteur DOIT refuser l'export si l'une de ces erreurs est détectée :

- résolution différente de 1080 × 1920 ;
- ratio différent de 9:16 ;
- police obligatoire non chargée ;
- asset manquant ;
- texte critique hors zone sûre ;
- texte tronqué ou débordant ;
- taille de texte sous le minimum ;
- CTA absent ou multiple ;
- durée nulle ou incohérente ;
- frame vide ;
- erreur JavaScript ;
- statut pédagogique non validé ;
- identifiant ou version manquants.

Le moteur DEVRAIT émettre un avertissement pour :

- contraste insuffisant ;
- plus de trois couleurs dominantes ;
- plus de trois animations simultanées ;
- accroche supérieure à deux lignes ;
- règle supérieure à trois lignes ;
- sous-titre supérieur à deux lignes ;
- CTA visible moins de 1,5 seconde ;
- logo trop grand ou trop proche d'un bord ;
- changement visuel absent pendant plus de quatre secondes.

### 21.1 Attributs de validation recommandés

Les éléments critiques DEVRAIENT exposer des attributs normalisés :

- data-critical pour une information qui doit rester dans la zone sûre ;
- data-role avec les valeurs hook, prompt, answer, explanation, subtitle, cta ou logo ;
- data-min-visible-ms pour la durée minimale ;
- data-source-id pour une preuve ou une référence ;
- data-allow-overflow égal à false par défaut.

### 21.2 Captures de contrôle

Le système DOIT générer automatiquement des captures :

- première frame ;
- frame de l'accroche ;
- frame du problème ;
- frame de la correction ;
- frame du CTA ;
- couverture ;
- frames à 25 %, 50 % et 75 % de la durée.

## 22. Revue humaine obligatoire

### 22.1 Revue de marque

- couleurs conformes ;
- polices conformes ;
- rayons, bordures et ombres cohérents ;
- logo correctement utilisé ;
- hiérarchie lisible ;
- aucun style générique étranger à l'application.

### 22.2 Revue pédagogique

- allemand exact ;
- explication exacte et suffisamment nuancée ;
- niveau et examen appropriés ;
- distinction claire entre règle générale et cas particulier ;
- sujet simulé non présenté comme officiel ;
- source conservée.

### 22.3 Revue éditoriale

- accroche directe dès la première seconde ;
- promesse tenue ;
- ton cru mais non humiliant ;
- un enseignement principal ;
- un CTA ;
- aucun remplissage ;
- titre de couverture compréhensible.

### 22.4 Revue audio

- voix intelligible ;
- allemand correctement prononcé ;
- musique sous la voix ;
- sous-titres synchronisés ;
- aucun pic ni saturation ;
- effets cohérents.

### 22.5 Revue juridique et confidentialité

- droits des images, musiques, sons et témoignages ;
- données personnelles masquées ;
- autorisation des copies ou commentaires ;
- pas de fausse affiliation ;
- pas de réussite garantie ;
- pas de résultat inventé.

## 23. Éléments interdits

Une vidéo Deutsch Exam NE DOIT PAS contenir :

- une couleur de marque improvisée ;
- une police fantaisie ;
- une introduction de logo ;
- un écran surchargé ;
- plus d'un CTA ;
- un dégradé néon comme identité principale ;
- du glassmorphism généralisé ;
- des emojis utilisés comme système d'icônes ;
- des effets 3D génériques sans fonction ;
- une capture d'application brute et illisible ;
- une erreur allemande non intentionnelle ;
- une correction sans explication ;
- une fausse note ;
- une fausse copie utilisateur ;
- un témoignage non vérifié ;
- un contenu humiliant ;
- une promesse absolue de réussite ;
- un logo d'organisme utilisé sans vérification ;
- un média sans droits ;
- du texte important sous l'interface de la plateforme.

## 24. Livrables d'un épisode

Chaque épisode validé comprend :

- vidéo maître MP4 ;
- image de couverture PNG ou JPG ;
- fichier de sous-titres SRT ou VTT ;
- manifeste YAML ou JSON ;
- fichier source de contenu ;
- identifiant de template ;
- versions du moteur, du thème et du template ;
- liste des assets ;
- sources pédagogiques ;
- statut des validations ;
- variante sans musique ;
- captures de contrôle.

Arborescence recommandée :

~~~text
renders/
  fr/
    2026-08/
      fr-goethe-b1-error-001/
        video.mp4
        video-no-music.mp4
        cover.png
        subtitles.srt
        manifest.yaml
        review/
~~~

## 25. Gouvernance et versionnement

### 25.1 Versions

- **themeVersion** change lorsqu'un token visuel ou une règle globale change ;
- **templateVersion** change lorsqu'un layout ou un timing change ;
- **engineVersion** change lorsque le moteur de rendu change ;
- **contentVersion** change lorsqu'un texte, audio ou exemple change.

Une vidéo doit rester reproductible avec les versions enregistrées dans son manifeste.

### 25.2 Mise à jour depuis l'application

À chaque évolution du design system mobile :

1. comparer les fichiers canoniques ;
2. identifier les tokens modifiés ;
3. décider si l'adaptation vidéo doit changer ;
4. incrémenter themeVersion ;
5. mettre à jour les variables CSS ;
6. rendre un jeu de vidéos de référence ;
7. effectuer la revue de régression ;
8. documenter la date d'entrée en vigueur.

### 25.3 Dérogations

Une dérogation doit indiquer :

- la règle concernée ;
- la raison ;
- la vidéo ou campagne ;
- le propriétaire de la décision ;
- la durée de validité ;
- l'impact sur la cohérence de marque.

Une tendance TikTok ne constitue pas à elle seule une justification pour abandonner les couleurs, polices ou règles de lisibilité.

## 26. Definition of Done

Une vidéo est prête à publier seulement si :

- [ ] elle est en 1080 × 1920, 9:16 ;
- [ ] les informations critiques sont dans la zone sûre ;
- [ ] Montserrat et Inter sont correctement chargées ;
- [ ] la palette Deutsch Exam est respectée ;
- [ ] les composants proviennent de la bibliothèque normalisée ;
- [ ] l'accroche apparaît dès la première image ;
- [ ] la preuve arrive dans les trois premières secondes ;
- [ ] le texte ne déborde pas ;
- [ ] le contraste et les tailles minimales sont respectés ;
- [ ] les sous-titres sont présents et synchronisés ;
- [ ] le mixage audio est propre ;
- [ ] l'allemand et l'explication sont validés ;
- [ ] le CTA est unique ;
- [ ] les assets et droits sont validés ;
- [ ] les versions et sources sont enregistrées ;
- [ ] les captures de contrôle ont été revues ;
- [ ] le fichier maître et la version sans musique sont exportés.

> Règle finale : aucune vidéo ne doit être seulement jolie. Elle doit être reconnaissable, lisible, exacte, directe et reproductible.
