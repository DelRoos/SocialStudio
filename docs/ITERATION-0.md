# Itération 0 — Laboratoire de faisabilité locale

Le laboratoire est accessible à l'adresse `/diagnostics/local` et depuis la sidebar « Faisabilité locale ».

## Ce qui est prouvé par le code

- ouverture et migration d'une base IndexedDB versionnée ;
- écriture, relecture et suppression dans OPFS ;
- empreintes SHA-256 des assets ;
- demande explicite de stockage persistant et estimation du quota ;
- aller-retour réel dans un Web Worker ;
- vérification d'une configuration WebCodecs VP9 720×1280 à 30 fps ;
- génération locale d'un PNG 720×1280 ;
- mixage synthétique avec `OfflineAudioContext` et export WAV ;
- vidéo WebM de six secondes issue d'un Canvas animé avec piste audio ;
- jobs, checkpoints, détection d'interruption et reprise ;
- élection d'un onglet orchestrateur avec Navigator Locks et BroadcastChannel ;
- import d'assets avec validation, métadonnées et stockage OPFS ;
- export/import autonome `.contentflow` avec manifest et vérification des empreintes ;
- mesures de durée et de taille des rendus ;
- manifest PWA et Service Worker activé en build de production ;
- politique locale des données visible dans l'interface.

## Procédure de validation manuelle

1. Exécuter `npm run build`, puis `npm start` dans Chrome ou Edge desktop.
2. Ouvrir `/diagnostics/local` et relancer le diagnostic.
3. Demander la persistance du stockage.
4. Importer au moins une image et un fichier audio.
5. Produire puis télécharger le PNG et le WAV.
6. Lancer la vidéo et interrompre le rendu, ou fermer l'onglet pendant celui-ci.
7. Rouvrir la page et reprendre le job interrompu.
8. Ouvrir un second onglet et vérifier qu'il reste observateur.
9. Exporter le projet `.contentflow`, puis le réimporter.
10. Relever le verdict et les benchmarks affichés.

## Limites encore à trancher par les essais

- La vidéo témoin utilise MediaRecorder pour produire un WebM lisible. WebCodecs est testé séparément ; le muxer segmenté final reste à choisir.
- La reprise de l'itération 0 relance uniquement le rendu court courant. La concaténation de segments encodés reste un risque de l'itération vidéo.
- Le mix WAV témoin est synthétique. Le catalogue accepte déjà les fichiers audio, mais le mix de pistes importées appartient à l'itération audio.
- Les appels LLM, recherche, voix et transcription ne sont pas testés tant que le fournisseur unique n'est pas choisi.
- Les performances et le verdict final ne peuvent pas être déclarés depuis le build : ils doivent être mesurés dans le navigateur sur les machines cibles.

## Règle de verdict

- `NO-GO` si une capacité critique est incompatible.
- `GO avec limitations` si les trois artefacts sont produits mais qu'une capacité critique reste limitée.
- `GO` uniquement si les capacités critiques et les trois rendus sont validés sur la machine cible.
- `Tests incomplets` tant que PNG, audio et vidéo n'ont pas tous été exécutés avec succès.
