# INK SLASH — Samurai Scroll Tic-Tac-Toe

A hand-inked **Comic-Book / Sumi-e Ink Duel** take on Tic-Tac-Toe rendered on textured washi paper with a dramatic 2.8-second opening animation, tactile katana brush strokes, Web Audio taiko synthesis, **3-Mark Vanish (No Draws)** mode, unbeatable AI, and an in-game **Dojo Market** filled with buyable cosmetics.

## ✨ Highlights

- **Sumi-e / Manga Aesthetic**: Warm cream washi parchment (`#F4EFE6`), procedural paper grain, halftone corner shading, angled speed-lines, organic SVG brush displacement filters, and drifting ink-blossom petals.
- **2.8-Second Opening Sequence** (click anywhere to skip, click the `INK SLASH` logo anytime to replay):
  1. **0.0s – 0.6s — The Unroll**: Scroll unfurls horizontally from the center with sliding wooden rollers and a filtered paper-rustle sound.
  2. **0.6s – 1.4s — Brushstroke Grid**: Four thick hand-brushed calligraphy strokes slash onto the paper sequentially.
  3. **1.4s – 2.1s — Title Stamp**: Huge `INK SLASH` stamp slams onto the board with radial ink dust, a crisp screen shake, a red `VS` wax seal, and a deep taiko drum thud.
  4. **2.1s – 2.8s — Duel Ready**: Title pins into the top bar, `CRIMSON X` / `INDIGO O` paper banners slide in, and `START DUEL` ink-fades into place.
- **Two Game Modes**:
  - **Classic**: Traditional 3-in-a-row duel.
  - **3-Mark Vanish (No Draws)**: Each player can only keep **3 marks** on the scroll at a time. When you're about to place your 4th mark, your oldest mark trembles with a dashed ink ring and fades to warning opacity—placing the 4th makes the oldest vanish in a puff of petals and an airy chime.
- **Opponent Options**:
  - **Master AI**: Unbeatable Minimax in Classic mode, plus a queue-aware Alpha-Beta search in 3-Mark Vanish mode.
  - **Apprentice AI**: Relaxed, human-like opponent great for warming up and earning Koban.
  - **2P Local**: Pass-and-play on the same screen.
- **Tactile Game Feel**:
  - Faint, trembling pencil ghost sketch when hovering empty squares.
  - **X** animates as two sequential rapid diagonal katana slashes with ink splatter droplets.
  - **O** draws itself 360° with a quick spring-scale wax-seal punch.
  - Winning triggers a thick anime impact slash across the winning squares, a brief 0.15s inverted/monochrome flash, manga speed-lines, particle bursts, and a crisp victory banner.
  - **Rematch** sweeps the board with a fast ink-wash wipe transition.
- **Dojo Market (Buyable Cosmetics)** — Earned via in-game **Koban** coins (no real money, saved in `localStorage`):
  - **Scroll Papers (5)**: Washi Cream, Aged Bamboo, Sakura Dawn, Imperial Gold, Midnight Sumi.
  - **X Blades (5)**: Crimson Blade, Obsidian Brush, Jade Dragon, Violet Thunder, Shogun Gold.
  - **O Seals (5)**: Cobalt Seal, Scarlet Sun, Jade Hanko, Amber Moon, Royal Crest.
  - **Slash VFX (5)**: Ink Droplets, Blossom Storm, Gold Leaf Burst, Ember Sparks, Thunder Bolts.
  - **Atmosphere (4)**: Ink Blossoms, Crimson Maple, Snow over Edo, Golden Fireflies.
  - **Taiko Audio Packs (3)**: Classic Dojo, Thunder Shrine, Bamboo Flute (with live test-sound preview).
  - Includes a **Daily +100 Koban** Dojo Stipend and duel rewards (`+25` Play/Draw, `+50` Win, `+100` Master AI Win, `+25` Vanish Bonus, `+15` Streak Bonus).
- **Zero-Dependency Web Audio Synth**: All sound effects (scroll unroll, dry-brush scratches, taiko drum thuds, vanish chimes, coin clinks, hanko equip stamps) are synthesized cleanly in code with no external MP3 files.

## 🚀 Run Locally

No build step required! Just serve the folder with any static server:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## 🌐 GitHub Pages

1. Go to **Settings → Pages** in this repository.
2. Under **Build and deployment**, select **Deploy from a branch**.
3. Choose `main` and `/ (root)`, then click **Save**.
4. Your duel will be live at `https://charliestrange.github.io/ink-slash/`.

## 📱 Android APK

INK SLASH includes a zero-dependency native Android WebView wrapper (`minSdk 24` / Android 7.0+, `targetSdk 35` / Android 15) that serves all bundled assets over `https://appassets.androidplatform.net/` so ES modules, `localStorage`, Canvas particles, and Web Audio synthesis run 100% offline with zero Maven/Gradle downloads.

```bash
./android/build-apk.sh
```

Outputs a zipaligned, v1/v2/v3-signed APK at `android/build/ink-slash-v1.0.0.apk` (~90 KB) with custom square and round hanko wax-seal launcher icons.

## 📁 Project Structure

```text
ink-slash/
├── index.html       # Semantic markup, SVG ink filters, board, intro & Dojo Market modal
├── styles.css       # Sumi-e visual system, 5 scroll themes & keyframe animations
├── js/
│   ├── app.js       # Game loop, 2.8s intro orchestrator, SVG marks & shop controller
│   ├── catalog.js   # 26 starter & buyable cosmetics across 6 categories
│   ├── store.js     # localStorage persistence (Koban, unlocks, stats, settings)
│   ├── audio.js     # Pure Web Audio API synthesis + 3 taiko sound packs
│   ├── particles.js # Dual-canvas ambient atmosphere & impact VFX engine
│   └── ai.js        # Classic Minimax & queue-aware 3-Mark Vanish Alpha-Beta AI
└── android/
    ├── AndroidManifest.xml
    ├── build-apk.sh          # Offline build script (aapt2, javac, d8, zipalign, apksigner)
    ├── generate_icons.py     # Pure-Python hanko wax-seal mipmap icon generator
    ├── res/                  # Theme, strings, and mipmap-mdpi..xxxhdpi launcher icons
    └── src/com/inkslash/game/MainActivity.java
```
