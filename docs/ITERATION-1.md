# Itération 1 — Workspace local

## Résultat

L’application gère maintenant un projet complet sans compte, backend, LLM ni appel réseau applicatif. La configuration structurée est conservée dans IndexedDB et les fichiers dans OPFS.

## Parcours disponible

1. La racine ouvre la liste locale : recherche, tri, filtres, duplication, archivage, corbeille, export et import.
2. La route projects/new ouvre l’éditeur YAML simplifié : prompt expert, dépôt ou collage, puis preview.
3. La route projects/[id] ouvre le tableau de bord : vue d’ensemble, configuration, design, assets, liens, règles, historique, sauvegardes et diagnostic.
4. La route projects/[id]/edit reprend le brouillon à sa dernière section ou à la section demandée.
5. La route diagnostics/local conserve les tests techniques de l’itération 0.

## Stockage et sûreté

- Base IndexedDB socialstudio-workspace, schéma version 1.
- Stores : projects, assets, events, checkpoints, settings et operations.
- Assets physiques écrits sous workspace/assets dans OPFS.
- Déduplication des fichiers par SHA-256 et références partagées entre projets.
- Les 12 sections structurées restent dans le modèle de données, sans imposer 12 formulaires à l’utilisateur.
- Les actions Copier, Analyser et Enregistrer restent fixées dans la barre inférieure.
- Checkpoint avant validation importante, import, duplication ou restauration.
- Suppression récupérable via la corbeille, puis destruction atomique des références et fichiers non partagés.
- Export .contentflow avec configuration, assets, journal, checkpoints et manifeste d’empreintes.
- Import refusé avant écriture si le format ou une empreinte est invalide.
- Trois prompts YAML copiables : projet complet, ancien brief marketing et ancien design system.
- Dépôt ou collage YAML avec détection du format et fusion non destructive des seuls champs reconnus.
- Checkpoint automatique avant la fusion YAML d’un projet déjà enregistré.
- Sauvegarde directe dans un dossier local lorsque File System Access est disponible ; le handle est mémorisé dans IndexedDB et la permission est revérifiée.

## Projet de référence

Un workspace vierge reçoit un projet Deutsch Exam complet avec :

- identité, produit, audience et objectifs ;
- design system, règles éditoriales, motion et audio ;
- trois références SVG créées localement dans OPFS ;
- licences internes confirmées ;
- statut complete et diagnostic vérifiable.

## Vérification

La commande npm.cmd run build valide la compilation Next.js, TypeScript, la collecte des pages et la génération statique.

## Limites volontaires

- Aucun agent, orchestrateur ou fournisseur LLM n’est encore connecté.
- Aucune production sociale n’est lancée dans cette itération.
- L’association d’un dossier externe dépend de File System Access (Chromium). Le téléchargement .contentflow reste disponible ailleurs.
- Les informations de licence sont déclaratives et ne constituent pas un avis juridique.
