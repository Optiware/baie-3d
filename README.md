# Baie 3D

Outil web pour préparer l'implantation physique, électrique et thermique d'une baie serveur 19 pouces en 3D avant l'intervention en salle.<br>
Web tool to plan the physical, power, and thermal layout of a 19-inch server rack in 3D before going to the server room.

![Aperçu](docs/captures/apercu.png)

<details>
<summary><b>🇫🇷 Français</b> (cliquer pour ouvrir)</summary>

<br>

### But
Préparer un montage de baie 12U, 24U ou 42U en vérifiant à l'avance l'encombrement en hauteur et en profondeur, la répartition des masses, la puissance électrique et la dissipation thermique, puis imprimer le plan de pose.

### Fonctionnalités
- Vue 3D interactive à l'échelle (1U = 4,445 cm, largeur 48,26 cm, profondeur réelle par équipement) avec façades avant et faces arrière distinctes.
- Glisser-déposer vertical directement dans la baie 3D avec aimantation au U et gabarit vert (libre) ou magenta (occupé).
- Vues prédéfinies (face, arrière, trois quarts) et coloration thermique par watts/U.
- Liste complète utilisable au clavier sans dépendre de la 3D, avec repli automatique si WebGL est absent.
- Contrôle des seuils électriques, mécaniques et de centre de gravité, annulation (`Ctrl+Z`), sauvegarde locale, import/export JSON et impression du tableau de montage.
- Interface bilingue FR/EN.

### Comment le calcul marche
- Les positions sont comptées en unités U depuis le bas (`U1` en bas). Un équipement de hauteur `u` posé à `position` occupe l'intervalle `[position, position + u - 1]`.
- Deux équipements entrent en collision si leurs intervalles se recoupent. La recherche de première place parcourt la baie de `U1` vers le haut.
- La dissipation thermique est calculée avec la conversion standard `BTU/h = W × 3,412`.
- Les règles de sécurité vérifient : puissance > 80 % (attention) et > 100 % (alerte), masse totale > charge maximale, onduleur dépassant la moitié basse de la baie, et équipement de plus de 20 kg placé au-dessus de la mi-hauteur.

### Technologies
- React 19, TypeScript strict, Vite 8
- Three.js (rendu à la demande, textures Canvas 2D, OrbitControls)
- CSS natif, polices Inter et JetBrains Mono, icônes Lucide
- Vitest pour les tests unitaires

### Lancer
```bash
npm install
npm run dev
```

### Tests
```bash
npm test
npm run build
```

### Structure
- `src/regles.ts` : types, placement, totaux, alertes, tri du plan de montage, import/export JSON validé
- `src/catalogue.ts` : modèles génériques d'équipements 19 pouces et configuration d'exemple
- `src/scene.ts` : scène Three.js autonome, textures de façades, glissement vertical et nettoyage mémoire
- `src/textes.ts` : traductions FR et EN
- `src/App.tsx` et `src/index.css` : interface, contrôles clavier, historique et impression
- `tests/regles.test.ts` : tests unitaires de la logique métier

</details>

<details>
<summary><b>🇬🇧 English</b> (click to open)</summary>

<br>

### Goal
Plan a 12U, 24U, or 42U rack installation ahead of time by checking U height, real equipment depth, weight balance, power draw, and heat output, then print the installation sheet.

### Features
- Scale 3D view (1U = 4.445 cm, width 48.26 cm, real depth per device) with distinct front and rear panels.
- Vertical drag-and-drop inside the 3D rack with U snapping and a green (free) or magenta (blocked) ghost guide.
- Preset camera angles (front, rear, three-quarter) and thermal heatmap mode based on watts per U.
- Full keyboard-accessible equipment list that works without 3D, plus automatic fallback when WebGL is unavailable.
- Power, load, and center-of-gravity alerts, undo (`Ctrl+Z`), `localStorage` persistence, validated JSON import/export, and printable mounting table.
- Bilingual FR/EN interface.

### How calculations work
- Positions are numbered from bottom to top (`U1` at the bottom). A device of height `u` at `position` spans `[position, position + u - 1]`.
- Overlap checks test interval intersection. First-fit placement scans upward starting at `U1`.
- Heat output uses the standard formula `BTU/h = W × 3.412`.
- Safety checks trigger on power above 80% (warning) and 100% (alert), total weight above maximum load, any UPS extending above the lower half, and any device heavier than 20 kg extending above mid-height.

### Tech stack
- React 19, strict TypeScript, Vite 8
- Three.js (on-demand rendering, 2D Canvas textures, OrbitControls)
- Plain CSS, Inter and JetBrains Mono fonts, Lucide icons
- Vitest for unit testing

### Run locally
```bash
npm install
npm run dev
```

### Tests
```bash
npm test
npm run build
```

### Project structure
- `src/regles.ts`: types, placement rules, totals, alerts, mounting order, validated JSON import/export
- `src/catalogue.ts`: generic 19-inch equipment templates and starter rack
- `src/scene.ts`: standalone Three.js scene, procedural panels, vertical drag, and resource disposal
- `src/textes.ts`: FR and EN strings
- `src/App.tsx` and `src/index.css`: UI layout, keyboard list, undo stack, and print styles
- `tests/regles.test.ts`: unit tests for business rules

</details>

---

Alexis Renazé – [github.com/Optiware](https://github.com/Optiware)
