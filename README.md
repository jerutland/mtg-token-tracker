<div align="center">
  <img src="public/pwa-192x192.png" alt="MTG Token Tracker" width="96" height="96" />

  <h1>MTG Token Tracker</h1>
  <p>A fast, dark-mode Commander companion for tracking Magic: The Gathering tokens on your phone—complete with automatic Scryfall token fetching, combat tracking, and an opponent-facing Board View.</p>

  <p>
    <a href="https://github.com/jerutland/mtg-token-tracker/releases/latest/download/MTG-Token-Tracker.apk">
      <img src="https://img.shields.io/badge/Download_Android_APK-v1.0.0-34A863?style=for-the-badge&logo=android&logoColor=white" alt="Download Android APK" />
    </a>
    &nbsp;
    <a href="https://github.com/jerutland/mtg-token-tracker/releases/latest">
      <img src="https://img.shields.io/badge/View_Releases-GitHub-C8A253?style=for-the-badge&logo=github&logoColor=black" alt="GitHub Releases" />
    </a>
  </p>
</div>

---

## Install on Android (30 Seconds)

1. Tap **[Download Android APK](https://github.com/jerutland/mtg-token-tracker/releases/latest/download/MTG-Token-Tracker.apk)** on your Android phone.
2. Tap **Open** when the download finishes (if prompted, allow **Install unknown apps** for your browser).
3. Tap **Install** and launch **MTG Token Tracker** from your home screen.

> **100% Free & Offline-Ready:** No account required. Once you import a deck on Wi-Fi, all token data and Scryfall artwork stay cached locally on your phone for game night.

---

## What It Does

- **Automatic Token Discovery via Scryfall** — Paste a decklist or deck URL and instantly pull every unique token your deck can create, with full art, power/toughness, color identity, and rules text.
- **Works With Your Favorite Deck Apps**
  - **ManaBox:** Share directly to MTG Token Tracker via Android's Share Sheet (`⋯ → Share → Text`), paste from clipboard, or import a ManaBox `.csv` export.
  - **Direct Deck Links:** Import and re-sync public decks from **Archidekt**, **Moxfield**, **Deckstats**, and **MTGGoldfish**.
  - **File Exports:** Supports `.csv`, `.txt`, `.dec`, `.cod` (Cockatrice), and `.mwDeck` files from Deckbox, Dragon Shield, MTGA, and MTGO.
- **Clean 3-Screen Mobile Swipe** — Swipe smoothly between **Decks**, **Catalog** (with instant search & filters), and **Field**.
- **Single-Column Field Controls & Combat Split** — Rows stay clean and single-column until you tap **Add attackers** (or **All**) or **Tap**, expanding that row into a `Ready | Attacking` split with a dead-attacker remove button and 1-tap **End turn** untap.
- **Opponent-Facing Board View** — Toggle **`List | Board`** at the top of the Field screen for a high-contrast, ability-sorted avatar grid (`Flying`, `Haste`, `Vigilance`, `Lifelink`, etc.) with large counts, P/T badges, tap-to-inspect full card text, and a 1-tap **Flip 180°** button so opponents across the table can read your board right-side up.
- **Optional Board Modifiers** — Tucked cleanly behind a single **Modifiers** button on the Field screen so the main UI stays uncluttered: toggle **Token Multipliers** (`×2`, `×3`, `×4` for *Doubling Season*, *Mondrak*, *Ojer Taq*), **Global Creature Anthems & Temporary Buffs** (`+P/+T` + granted keywords like *Trample* / *Vigilance* / *Double strike* with optional auto-clear on End turn), and opt-in **Summoning Sickness** tracking.

---

## Quick Import from ManaBox

1. Open your deck in **ManaBox**.
2. Tap **`⋯` → Share → Text** and choose **MTG Token Tracker** from Android's Share Sheet *(or copy the text and tap **Paste clipboard** inside the app's Import sheet)*.
3. Tap **Import & Fetch Tokens** — all tokens load automatically with Scryfall art.

---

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

---

## Privacy & Legal

- **Privacy:** All decks and game states are stored locally on your device. This app does not collect analytics, accounts, or personal data.
- **Wizards of the Coast Fan Content Policy:** MTG Token Tracker is unofficial Fan Content permitted under the Wizards of the Coast Fan Content Policy. Not approved/endorsed by Wizards. Portions of the materials used are property of Wizards of the Coast. ©Wizards of the Coast LLC.
- **Card Data & Artwork:** Powered by the [Scryfall API](https://scryfall.com/).
