<div align="center">
  <img src="docs/banner.svg" alt="MTG Token Tracker — Commander Tabletop Token Companion" width="100%" />

  <br />

  <p>
    <a href="https://github.com/jerutland/mtg-token-tracker/releases/latest/download/MTG-Token-Tracker.apk">
      <img src="https://img.shields.io/badge/Download_Android_APK-v1.0.0-D4AF66?style=for-the-badge&logo=android&logoColor=140F0A&labelColor=171310" alt="Download Android APK" />
    </a>
    &nbsp;
    <a href="https://github.com/jerutland/mtg-token-tracker/releases/latest">
      <img src="https://img.shields.io/badge/View_Releases-GitHub-F0E6D2?style=for-the-badge&logo=github&logoColor=D4AF66&labelColor=171310" alt="GitHub Releases" />
    </a>
    &nbsp;
    <a href="https://scryfall.com/">
      <img src="https://img.shields.io/badge/Powered_By-Scryfall_API-4B83B8?style=for-the-badge&labelColor=171310" alt="Powered by Scryfall API" />
    </a>
    &nbsp;
    <img src="https://img.shields.io/badge/100%25_Free-Offline_Ready-4B9460?style=for-the-badge&labelColor=171310" alt="100% Free and Offline Ready" />
  </p>
</div>

<p align="center">
  <img src="docs/wubrg-divider.svg" alt="" width="100%" />
</p>

## Install on Android (30 Seconds)

1. Tap **[Download Android APK](https://github.com/jerutland/mtg-token-tracker/releases/latest/download/MTG-Token-Tracker.apk)** on your Android phone.
2. Tap **Open** once the download completes *(if prompted, allow **Install unknown apps** for your browser)*.
3. Tap **Install** and launch **MTG Token Tracker** from your home screen.

> **100% Free & Offline-Ready** — No accounts, ads, or tracking. Once a deck is imported on Wi-Fi, all token metadata and Scryfall artwork stay cached locally on your phone for game night.

<p align="center">
  <img src="docs/wubrg-divider.svg" alt="" width="100%" />
</p>

## Tabletop Features

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>Deck List &amp; Instant Scryfall Import</h3>
      <p>
        Paste a decklist, share straight from <strong>ManaBox</strong>, upload a file, or link a public deck from <strong>Archidekt</strong>, <strong>Moxfield</strong>, <strong>Deckstats</strong>, or <strong>MTGGoldfish</strong>. Automatically discovers every unique token your deck creates with Scryfall artwork, rules text, and a 2×2 art mosaic on each deck card.
      </p>
    </td>
    <td width="50%" valign="top">
      <h3>Fast, Clutter-Free Catalog</h3>
      <p>
        Large full-width token titles, frosted-glass P/T badges over each cover art preview, full WUBRG multi-color gradient borders, hidden-zero steppers that prevent misclicks, instant search &amp; filter pills, a 2-tap <strong>Clear all</strong> reset, and an auto-hiding magnifying <strong>A–Z quick-scroll rail</strong> on larger token libraries.
      </p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>Single-Column Combat &amp; Universal Tapping</h3>
      <p>
        Engaged rows expand into aligned <strong>Ready</strong>, <strong>Attacking</strong>, and <strong>Tapped</strong> rows so every counter lines up cleanly. Tap creatures, Treasures, or Food for <em>Baylen</em>, <em>Convoke</em>, <em>Improvise</em>, <em>Jaheira</em>, or <em>Earthcraft</em> without sacrificing them — prioritizing summoning-sick tokens first — with 1-tap <strong>End turn</strong> cleanup.
      </p>
    </td>
    <td width="50%" valign="top">
      <h3>Opponent-Facing Board View &amp; Modifiers</h3>
      <p>
        Toggle <strong><code>List | Board</code></strong> for a compact 3×3 (or 2×) artwork grid sorted by combat ability (<em>Flying</em>, <em>Haste</em>, <em>Vigilance</em>, <em>Lifelink</em>, etc.) with a 1-tap <strong>Flip 180°</strong> that rotates only the board while keeping controls upright. Optional <strong>Modifiers</strong> cover <code>×2</code>–<code>×4</code> token multipliers, global <code>+P/+T</code> anthems &amp; granted keywords, and opt-in summoning sickness.
      </p>
    </td>
  </tr>
</table>

<p align="center">
  <img src="docs/wubrg-divider.svg" alt="" width="100%" />
</p>

## Quick Import from ManaBox

1. Open your deck in **ManaBox**.
2. Tap **`⋯` → Share → Text** and choose **MTG Token Tracker** from Android's Share Sheet *(or copy the text and tap **Paste clipboard** inside the app's Import drawer)*.
3. Tap **Import & Fetch Tokens** — all tokens load automatically with Scryfall artwork.

**Also supported:** ManaBox `.csv` (uses Scryfall IDs directly), Archidekt, Moxfield, Deckstats, MTGGoldfish URLs, Deckbox, Dragon Shield, Cockatrice `.cod`, `.txt`, `.dec`, and `.mwDeck`.

<p align="center">
  <img src="docs/wubrg-divider.svg" alt="" width="100%" />
</p>

<details>
<summary><strong>Developer Setup &amp; Building From Source</strong></summary>

### Prerequisites
- Node.js 18+
- Android Studio (for building Android APKs via Capacitor)

### Run Locally
```bash
npm install
npm run dev
```

### Build & Sync Android
```bash
npm run build
npx cap sync android
```

Open `android/` in Android Studio or build directly with Gradle:
```bash
cd android
./gradlew assembleDebug
```

To build a signed release APK, create `android/keystore.properties` (gitignored) pointing to your `.jks` keystore and run `./gradlew assembleRelease`.

</details>

<br />

## Privacy & Legal

- **Privacy:** All decks and battlefield states are stored locally on your device. No accounts, analytics, or personal data are collected.
- **Wizards of the Coast Fan Content Policy:** MTG Token Tracker is unofficial Fan Content permitted under the Wizards of the Coast Fan Content Policy. Not approved/endorsed by Wizards. Portions of the materials used are property of Wizards of the Coast. ©Wizards of the Coast LLC.
- **Card Data & Artwork:** Powered by the [Scryfall API](https://scryfall.com/).
