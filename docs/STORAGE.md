# Système de sauvegarde — Référence complète

> Documentation de référence pour comprendre, utiliser et étendre le système de sauvegarde des projets dans SocialStudio.

---

## 1. Objectifs

Le système de sauvegarde répond à quatre besoins :

1. **Persistance locale immédiate** — sauver dans le navigateur sans configuration
2. **Portabilité** — pouvoir déplacer / archiver / versionner ses projets en dehors du navigateur
3. **Sync sans backend** — accéder au même projet sur plusieurs machines (via OneDrive / Google Drive / Git)
4. **Zéro dépendance externe** — pas de serveur, pas d'auth, pas de compte

**Non-objectif** : sync temps réel entre navigateurs différents ouverts simultanément. Ça viendra avec Firebase.

---

## 2. Architecture — les 3 couches

Trois mécanismes de stockage complémentaires cohabitent :

```
┌──────────────────────────────────────────────────────────┐
│                     Couche RUNTIME                        │
│  Zustand store (React state réactif) — useUserProjects   │
└─────────────────────────┬────────────────────────────────┘
                          │
        ┌─────────────────┼──────────────────┐
        ▼                 ▼                  ▼
┌───────────────┐  ┌──────────────┐  ┌──────────────────┐
│  Couche 1     │  │  Couche 2    │  │   Couche 3       │
│  IndexedDB    │  │  Dossier     │  │   Export/Import  │
│  (défaut,     │  │  local (FSA) │  │   fichier JSON   │
│   toujours    │  │  (opt-in)    │  │   (manuel)       │
│   actif)      │  │              │  │                  │
└───────────────┘  └──────────────┘  └──────────────────┘
```

### Couche 1 — IndexedDB (défaut, toujours actif)

- **Où** : DB `socialstudio-store`, object store `keyval`, clé `socialstudio-projects`
- **Format** : un blob JSON qui contient tous les `userProjects` (Zustand persist)
- **Comportement** : sync auto Zustand ↔ IDB
- **Avantage** : toujours dispo, aucune permission requise
- **Limite** : cloisonné à un navigateur + profil + machine
- **Fallback silencieux** : si IDB fail, `localStorage` prend le relais

### Couche 2 — Dossier local (opt-in)

- **Où** : un dossier de ton disque que tu choisis
- **Format** : arborescence structurée (voir §5)
- **Comportement** : sync auto depuis la Couche 1, écriture debounced 500 ms par projet
- **Avantage** : portable, versionnable, sync cloud via OneDrive/Drive
- **Limite** : File System Access API — Chrome/Edge/Brave/Opera uniquement

### Couche 3 — Export/Import fichier (manuel)

- **Où** : un fichier `.socialstudio.json` par projet, téléchargé/uploadé à la demande
- **Format** : voir `ProjectExportFile` dans [lib/store/projects.ts](../lib/store/projects.ts)
- **Comportement** : action utilisateur explicite
- **Avantage** : marche partout (Firefox, Safari, mobile), pas de permission
- **Usage** : backup ponctuel, partage d'un seul projet

---

## 3. Emplacements physiques

| Donnée | Emplacement |
|---|---|
| Projets utilisateur (blob complet) | `IndexedDB : socialstudio-store > keyval > socialstudio-projects` |
| Handle du dossier local | `IndexedDB : socialstudio-fs > handles > root` |
| Adaptateur Zustand cache | idem `socialstudio-store` |
| Fichiers du dossier local | Dossier choisi par le user (arborescence §5) |
| Projets fixtures | En dur dans le code — jamais dans IDB, jamais dans le dossier |

---

## 4. Cycle de vie d'un projet

### Création

```
User remplit /projects/new
      ▼
useAddProject()(payload)          [Zustand action]
      ▼
Zustand update state              [runtime réactif]
      ▼
     ┌──────────────────┬─────────────────────────┐
     ▼                  ▼                          ▼
persist middleware   subscription             UI re-render
    (Zustand)        (initFolderSync)         (React)
     ▼                  ▼
IDB : socialstudio    Si folder mode actif :
-store               écriture debounced 500 ms
                     vers projects/{id}/*
```

### Lecture au démarrage

```
App boot
   ▼
useUserProjects (Zustand persist)
   ▼
Hydration depuis IDB (idbStorage.getItem)
   │
   │  (migration one-shot si legacy localStorage)
   ▼
State prêt → hooks React re-render

Parallèlement, Dashboard mount :
   ▼
initFolderSync()               [subscription store → sync]
useFolderMode.bootstrap()      [restaure handle depuis IDB]
   ▼
Si status = "connected" → la sync est active pour les prochaines mutations
Sinon → mode IDB seul
```

**Note importante** : par défaut, l'IDB reste la source de vérité au démarrage. Pour hydrater depuis le dossier, l'utilisateur doit cliquer "Recharger depuis le dossier" (`loadFromFolder()`).

### Update

Toute mutation `useUserProjects.setState(...)` déclenche :

1. Update immédiat du state runtime
2. Écriture async vers IDB (Zustand persist)
3. Subscription détecte le diff `previous` vs `current`
4. Pour chaque projet modifié → `scheduleProjectWrite(project)` (debounced 500 ms)
5. Pour chaque projet supprimé → `syncProjectDeletion(id)`

### Suppression

```
useDeleteProject()(id)
      ▼
Zustand state remove
      ▼
subscription : id présent dans prev, absent dans current
      ▼
syncProjectDeletion(id)
      ▼
removeDirectory(root, "projects/{id}")   [récursif]
writeIndex(root, projets restants)
appendEvent(root, { action: "project-deleted", projectId: id })
```

---

## 5. Structure de fichiers dans le dossier local

Un dossier configuré contient exactement :

```
{Ton dossier}/
├── projects.json              ← index (id, name, updatedAt) — lecture rapide
├── events.json                ← log horodaté des actions (500 max, FIFO)
└── projects/
    ├── {project-id}/
    │   ├── project.json       ← metadata Project SANS binaires
    │   ├── brand-tokens.json  ← parsedDesign (couleurs, polices, motion)
    │   ├── brand/
    │   │   └── logo.{png|svg|jpg|webp}
    │   ├── assets/
    │   │   ├── {asset-id}.{ext}
    │   │   └── ...
    │   ├── productions/       ← vide, réservé (motion productions futures)
    │   ├── renders/           ← vide, réservé (rendus vidéo finaux)
    │   └── exports/           ← vide, réservé (fichiers d'export)
    └── ...
```

### Schéma d'un `project.json`

```jsonc
{
  "id": "deutsch-exam",
  "name": "Deutsch Exam",
  "description": "Prépa Goethe, TELC, ÖSD…",
  "color": "linear-gradient(135deg, #FFCC00, #E6B800)",
  "briefsCount": 12,
  "activeCount": 3,
  "lastActivity": "il y a 2 h",
  "brandTone": "positif, direct, chaleureux",
  "logoRef": {                                    // ← référence, pas base64
    "path": "brand/logo.svg",
    "mimeType": "image/svg+xml",
    "size": 842
  },
  "assets": [
    {
      "id": "asset_abc123",
      "name": "photo1.jpg",
      "displayName": "photo1",
      "description": "",
      "kind": "image",
      "size": 245680,
      "mimeType": "image/jpeg",
      "dimensions": { "width": 1920, "height": 1080 },
      "aspectRatio": "16:9",
      "ref": {                                    // ← référence, pas base64
        "path": "assets/asset_abc123.jpg",
        "mimeType": "image/jpeg",
        "size": 245680
      }
    }
  ],
  "socialPlatforms": [
    { "id": "tiktok", "handle": "@deutschexam", "isPrimary": true }
  ],
  "parsedDescription": { /* ...tel quel... */ }
  // parsedDesign est dans brand-tokens.json, pas ici
}
```

### Règles d'or

- **Aucun base64 dans un `.json`** — tous les binaires sont extraits en vrais fichiers
- **Un projet = un dossier autonome** — copier `projects/deutsch-exam/` suffit à archiver le projet
- **`project.json` référence les fichiers en chemin relatif** au dossier `{project-id}/`
- **`brand-tokens.json` est séparé** pour respecter le split spec (`brand_tokens` comme store à part)
- **Les 5 sous-dossiers sont créés dès la 1ère écriture** même s'ils sont vides (structure prévisible pour scripts externes)

---

## 6. API des modules

### `lib/storage/folder-sync.ts` — Helpers File System Access

Interactions bas niveau avec la FSA API. Ne connaît rien de Project.

| Fonction | Rôle |
|---|---|
| `isFileSystemAccessSupported()` | Test capability (Chrome/Edge/Brave/Opera → true) |
| `pickDirectory()` | Ouvre le picker natif, retourne un handle |
| `verifyPermission(handle, { request })` | Query ou request la permission readwrite |
| `persistHandle(handle)` | Sauve le handle en IDB (`socialstudio-fs`) |
| `restoreHandle()` | Récupère le handle sauvé (null si absent) |
| `forgetHandle()` | Efface le handle sauvé |
| `writeJson(root, path, data)` | Écrit un objet JSON à un chemin relatif |
| `writeText(root, path, string)` | Idem, texte brut |
| `writeBlob(root, path, blob)` | Idem, binaire |
| `readJson<T>(root, path)` | Lit et parse, null si absent |
| `readText(root, path)` | Lit texte brut, null si absent |
| `readBlob(root, path)` | Lit binaire, null si absent |
| `deleteFile(root, path)` | Supprime un fichier |
| `removeDirectory(root, path)` | Supprime récursivement un dossier |
| `ensureDirectory(root, path)` | Crée le dossier (et parents) si absent |
| `listChildren(root, path)` | Liste `{name, kind: file\|directory}` |

Notes :
- Toutes les fonctions résolvent les chemins imbriqués (`"a/b/c/file.txt"`) et créent les parents au besoin en écriture
- Toutes les opérations de lecture sont **safe** (retour null si non trouvé, jamais throw)
- `deleteFile` et `removeDirectory` sont silencieuses en cas d'absence

### `lib/storage/project-serializer.ts` — Transformation Project ↔ fichiers

Connaît le schéma Project. S'appuie sur `folder-sync`.

| Fonction | Rôle |
|---|---|
| `writeProject(root, project)` | Écrit un projet complet (structure + `project.json` + binaires + `brand-tokens.json`) |
| `readProject(root, id)` | Reconstruit un Project depuis les fichiers (base64 rebuilt) |
| `readAllProjects(root)` | Lit tous les projets présents dans `projects/` |
| `removeProject(root, id)` | Supprime récursivement `projects/{id}/` |
| `writeIndex(root, projects)` | Réécrit `projects.json` |
| `readIndex(root)` | Lit `projects.json` |
| `appendEvent(root, entry)` | Ajoute une entrée dans `events.json` (cap 500) |
| `ensureProjectStructure(root, id)` | Crée les 5 sous-dossiers pour un id |

### `lib/store/folder-mode.ts` — Store Zustand du mode dossier

État réactif du mode dossier + actions.

```ts
type FolderStatus =
  | "unsupported"   // navigateur incompatible
  | "unset"         // aucun dossier choisi
  | "reconnecting"  // handle restauré, vérification permission
  | "denied"        // permission refusée par le user
  | "connected"     // OK, prêt à écrire
  | "error"         // erreur technique

interface FolderModeState {
  status: FolderStatus
  handle: FileSystemDirectoryHandle | null
  folderName: string | null
  error: string | null
  bootstrapped: boolean

  bootstrap: () => Promise<void>    // à appeler au démarrage
  pick: () => Promise<void>         // ouvre le picker
  reconnect: () => Promise<void>    // re-demande la permission
  disconnect: () => Promise<void>   // oublie le dossier
}
```

Consommation React :
```ts
const status = useFolderMode(s => s.status);
const pick = useFolderMode(s => s.pick);
```

### `lib/store/projects.ts` — Store projets + sync

En plus du CRUD Zustand classique :

| Fonction | Rôle |
|---|---|
| `initFolderSync()` | Setup la subscription store → dossier (idempotent) |
| `syncAllToFolder()` | Migration initiale : IDB → dossier (bulk write) |
| `loadFromFolder()` | Chargement inverse : dossier → IDB (remplace le state) |
| `exportProject(id)` | Télécharge un `.socialstudio.json` |
| `readImportFile(file)` | Parse un fichier import, détecte conflit |
| `applyImport(preview, resolution)` | Applique un import (`replace` / `keep-both` / `skip`) |

---

## 7. Fonctionnement de la sync automatique

### Debounce par projet

Chaque projet a son propre timer. Modifier le nom du projet A ne déclenche pas d'écriture du projet B.

```
User tape dans le champ nom (5 caractères en 500 ms)
      ▼
5 updates du state Zustand
      ▼
5 fois la subscription est appelée
      ▼
5 fois scheduleProjectWrite(projectA) — chaque appel reset le timer
      ▼
500 ms après la dernière frappe : UNE seule écriture
```

### Écriture atomique par projet

Chaque flush d'un timer fait :
1. `writeProject(root, project)` — écrit `project.json` + `brand-tokens.json` + binaires si changés
2. `writeIndex(root, all)` — met à jour `projects.json` global
3. `appendEvent(root, { action: "project-updated", ... })`

Si une écriture échoue, elle est loggée en console mais n'interrompt pas le runtime. Le projet reste dans IDB (source de vérité runtime).

### Diff dans la subscription

```ts
useUserProjects.subscribe((state) => {
  const current = state.userProjects;
  const prev = previous;
  const prevMap = new Map(prev.map((p) => [p.id, p]));
  const currMap = new Map(current.map((p) => [p.id, p]));

  // Ajouts / modifs
  for (const [id, p] of currMap) {
    if (prevMap.get(id) !== p) scheduleProjectWrite(p);
  }
  // Suppressions
  for (const id of prevMap.keys()) {
    if (!currMap.has(id)) void syncProjectDeletion(id);
  }
  previous = current;
});
```

Le compare est **par référence** (===) parce que Zustand crée des nouvelles refs à chaque mutation.

---

## 8. Migration & scénarios utilisateur

### Premier setup

1. User clique le chip "Configurer un dossier" (dashboard)
2. Dialog s'ouvre → "Choisir un dossier"
3. Native picker s'affiche → user sélectionne
4. Permission "readwrite" demandée → user accepte
5. Handle persisté en IDB (`socialstudio-fs`)
6. Statut passe à `connected`
7. **User doit cliquer "Écrire tous les projets"** pour migrer l'existant IDB → dossier
   (la sync auto ne rattrape pas rétroactivement, elle ne capte que les futures mutations)

### Redémarrage du navigateur

1. App boot → `bootstrap()` appelé
2. `restoreHandle()` récupère le handle depuis IDB
3. `verifyPermission(handle, { request: false })` — sans re-prompt
4. Si `"granted"` → statut `connected`, sync reprend
5. Si `"prompt"` → statut `denied`, user doit re-cliquer pour re-consentir
6. Chrome/Edge gardent souvent la permission ; c'est le comportement navigateur, pas l'app

### Changer de dossier

1. Depuis le dialog → bouton "Changer de dossier"
2. Nouveau picker → nouveau handle
3. Nouveau handle persisté (remplace l'ancien)
4. **Le contenu de l'ancien dossier n'est PAS supprimé** — le user peut l'archiver
5. Le nouveau dossier commence vide → cliquer "Écrire tous les projets" pour re-migrer

### Changer de PC (via OneDrive/Drive)

```
PC 1                                          PC 2
────                                          ────
Configure dossier C:\OneDrive\Studio\         Rien
Crée/modifie projets                          Rien
    ▼                                         (OneDrive sync en fond)
Écrit dans C:\OneDrive\Studio\
    ▼
(OneDrive sync)              ─────────────►   Fichiers présents dans C:\OneDrive\Studio\
                                                    ▼
                                              Ouvre SocialStudio (URL ou PWA)
                                                    ▼
                                              Chip "Configurer un dossier"
                                                    ▼
                                              Pointe vers C:\OneDrive\Studio\
                                                    ▼
                                              Clique "Recharger depuis le dossier"
                                                    ▼
                                              Tous les projets réapparaissent
```

### Changer de PC (via Git)

```
PC 1                                          PC 2
────                                          ────
Configure dossier D:\my-studio-data\
git init && git add . && git commit
git push origin main
                             ─────────────►   git clone https://...
                                              Ouvre SocialStudio
                                              Pointe vers le clone
                                              "Recharger depuis le dossier"
```

**Pattern intéressant** : le dossier de données peut être un vrai repo Git indépendant du repo code de SocialStudio. Historique complet des modifs de projets.

---

## 9. Limites et cas particuliers

### Compat navigateur

| Navigateur | IDB | FSA (dossier local) | Export/Import |
|---|---|---|---|
| Chrome desktop | ✅ | ✅ | ✅ |
| Edge desktop | ✅ | ✅ | ✅ |
| Brave / Opera / Arc | ✅ | ✅ | ✅ |
| Firefox | ✅ | ❌ | ✅ |
| Safari | ✅ | ❌ | ✅ |
| Mobile (tout) | ✅ | ❌ | ✅ |

Sur navigateur non compatible : le mode dossier affiche `unsupported`, l'app fonctionne quand même avec IDB seul + export/import manuel.

### Conflits multi-onglets / multi-devices

- **Deux onglets du même navigateur ouverts** : le dernier `writeProject` gagne, l'autre onglet ne détecte pas la modif externe. Éviter.
- **Deux PC avec OneDrive** : si tu modifies sur PC 1 et PC 2 en même temps, OneDrive résout par "dernier write gagne". L'autre modif est perdue.
- **Recommandation** : usage solo, une machine à la fois.

### Quotas

- **IndexedDB** : ~60 % du disque libre en général. Rare de saturer.
- **Dossier local** : limite = espace libre du disque. Aucune limite navigateur.
- **Base64 des assets** : gonfle de +33 % en RAM (temporaire). Sur disque, les binaires sortent en vrais fichiers → pas de surcoût.

### Permission révoquée

Le navigateur peut révoquer la permission dans plusieurs cas :
- User utilise "Effacer les données du site"
- User révoque manuellement via l'icône dans la barre d'adresse
- Certaines mises à jour navigateur (rare)

Statut passe à `denied`. Le user doit cliquer "Redemander la permission" (le handle est encore valide, juste sans droit d'accès).

### Handle qui pointe vers un dossier disparu

Si le user supprime / renomme le dossier après l'avoir configuré, la prochaine écriture throw. On log en console, le state reste dans IDB. Pas de mécanisme auto de "re-picker" pour l'instant — le user doit disconnect + re-pick.

### Fixtures vs user projects

- Les projets fixtures (deutsch-exam, alter-ego, wanda-land…) sont **définis dans le code** ([lib/fixtures/projects.ts](../lib/fixtures/projects.ts))
- Ils apparaissent dans `useAllProjects()` mais ne sont PAS écrits dans le dossier local
- Si tu exportes un fixture puis l'importes, il devient un user project (change de nature)
- `isUserProject(id)` retourne `true` uniquement pour les projets créés par le user

---

## 10. Comment étendre

### Ajouter un nouveau type de fichier par projet (ex : script)

1. Ajouter le champ dans `Project` (dans `lib/fixtures/projects.ts`)
2. Dans `writeProject` (project-serializer.ts) :
   - Si le champ contient du binaire ou est volumineux : extraire vers un fichier dans un sous-dossier (créer un nouveau sous-dossier si besoin, ajouter dans `SUBFOLDERS`)
   - Sinon : le laisser dans `project.json` via le spread
3. Dans `readProject` : reconstruire depuis le fichier
4. Type-check + tester

### Migrer vers un format `projects/{id}.json` monolithique

Aujourd'hui `projects/{id}/project.json` est déjà par projet. Si on voulait revenir à un fichier plat sans dossier :
- Modifier `projectRoot(id)` pour retourner `""` (racine)
- Écrire directement `projects/{id}.json`
- Perdre les sous-dossiers (brand, assets, etc.) → réintégrer les binaires en base64 dans le JSON
- **Déconseillé** — on a fait le choix inverse volontairement

### Passer à Firebase (long terme)

Le pattern à suivre :
1. Créer `lib/storage/firebase-sync.ts` avec la même interface que `folder-sync.ts` (write/read/delete par path)
2. Créer `lib/store/firebase-mode.ts` (comme `folder-mode.ts`) avec état connecté / auth requise / etc.
3. Dans `projects.ts`, la subscription peut dispatcher vers **plusieurs cibles** en parallèle (folder ET firebase)
4. Ajouter la résolution de conflits (lastWriteWins avec timestamp, ou merge par champ)
5. UI : nouveau chip "Cloud connecté"

Le fait d'avoir déjà séparé serializer / storage / mode facilite l'ajout.

### Splitter les gros assets (streaming)

Aujourd'hui un asset de 500 MB serait chargé en RAM entièrement pour convertir en base64. Améliorations possibles :
- Utiliser `URL.createObjectURL(blob)` au lieu de base64 dans `readProject` → l'asset reste en fichier, l'URL est temporaire
- Refactorer `Project.assets[].url` pour être soit data URL soit object URL
- Adapter les composants qui consomment `url`

Non prioritaire tant qu'on ne dépasse pas ~50 MB par asset.

---

## 11. Références croisées

- **Types Project** : [lib/fixtures/projects.ts](../lib/fixtures/projects.ts)
- **Store principal** : [lib/store/projects.ts](../lib/store/projects.ts)
- **Adaptateur IDB pour Zustand** : [lib/store/idb-storage.ts](../lib/store/idb-storage.ts)
- **Mode dossier (state)** : [lib/store/folder-mode.ts](../lib/store/folder-mode.ts)
- **Helpers FSA** : [lib/storage/folder-sync.ts](../lib/storage/folder-sync.ts)
- **Serializer projet** : [lib/storage/project-serializer.ts](../lib/storage/project-serializer.ts)
- **UI setup** : [components/setup/FolderSetupDialog.tsx](../components/setup/FolderSetupDialog.tsx)
- **UI import** : [components/project/ImportProjectDialog.tsx](../components/project/ImportProjectDialog.tsx)
- **Chip statut dashboard** : [app/page.tsx](../app/page.tsx)
- **Spec original** : [docs/ITERATION-1.md](./ITERATION-1.md), [docs/SPEC.md](./SPEC.md)

---

## 12. Résumé exécutif

**Un utilisateur qui n'a rien configuré** : ses projets sont sauvés dans IndexedDB, invisibles hors du navigateur. Il peut exporter/importer un projet à la fois via `.socialstudio.json`.

**Un utilisateur qui a configuré un dossier local** : chaque projet est **aussi** un dossier autonome sur son disque, avec ses vrais fichiers (logo.png, assets/*.jpg). Modifier un projet dans l'app écrit le fichier correspondant sous 500 ms. Il peut copier ce dossier vers un autre PC, l'archiver, le versionner Git, le laisser dans OneDrive.

**Un utilisateur qui veut sync multi-device** : il place son dossier de données dans un dossier synchronisé cloud (OneDrive, Google Drive, Dropbox) OU dans un repo Git. La sync est faite par ces outils externes, pas par SocialStudio.

**Pour un vrai temps réel multi-device** : ajouter Firebase (pas encore fait, structure prête à l'accueillir).
