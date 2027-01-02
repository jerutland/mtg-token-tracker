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
    <a href="docs/USER_GUIDE.md">
      <img src="https://img.shields.io/badge/User_Guide-Read_Docs-E6CFA0?style=for-the-badge&logo=readthedocs&logoColor=140F0A&labelColor=171310" alt="Read User Guide" />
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

## Screenshots

<p align="center">
  <img src="docs/screenshots/portrait-catalog.png" alt="Token Catalog" width="31%" />
  &nbsp;
  <img src="docs/screenshots/portrait-field.png" alt="Battlefield Combat & Tapping" width="31%" />
  &nbsp;
  <img src="docs/screenshots/portrait-board.png" alt="Opponent-Facing Board View" width="31%" />
</p>

<p align="center">
  <img src="docs/wubrg-divider.svg" alt="" width="100%" />
</p>

## Install on Android

1. Tap **[Download Android APK](https://github.com/jerutland/mtg-token-tracker/releases/latest/download/MTG-Token-Tracker.apk)** on your Android phone.
2. When the download finishes, tap **Open**.
3. If Android asks for permission, allow **Install unknown apps** for your browser.
4. Tap **Install**.
5. Start **MTG Token Tracker** from your home screen.

> **Free and Offline-Ready:** You do not need an account. After you import a deck on Wi-Fi, the app saves all token data and Scryfall artwork on your phone for offline play.
>
> **Full Documentation:** Read the complete **[User Guide (ASD-STE100)](docs/USER_GUIDE.md)** with control screenshots and step-by-step instructions—or tap the **Book icon** on the **Deck List** screen inside the app.

<p align="center">
  <img src="docs/wubrg-divider.svg" alt="" width="100%" />
</p>

## Features

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>Deck List and Scryfall Import</h3>
      <p>
        Import decks from <strong>ManaBox</strong>, <strong>Archidekt</strong>, <strong>Moxfield</strong>, <strong>Deckstats</strong>, <strong>MTGGoldfish</strong>, or local deck files. The app finds every unique token in your deck through Scryfall and downloads its artwork and rules text. Each deck card shows a 2×2 art preview and your active token count.
      </p>
    </td>
    <td width="50%" valign="top">
      <h3>Token Catalog</h3>
      <p>
        Each row shows a large token name, a translucent power/toughness badge on the art preview, and a color-identity gradient bar. Zero counts stay hidden while the <code>-</code> and <code>+</code> buttons keep fixed spacing to prevent wrong taps. Use search, filter buttons, <strong>Clear all</strong>, or the A–Z scroll bar to find tokens fast.
      </p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>Field Combat and Tapping</h3>
      <p>
        When tokens attack or become tapped, the row opens into aligned <strong>Ready</strong>, <strong>Attacking</strong>, and <strong>Tapped</strong> lines. You can tap creatures, Treasures, or Food for abilities such as <em>Baylen</em>, <em>Convoke</em>, <em>Improvise</em>, or <em>Jaheira</em> without sacrificing them. The app taps summoning-sick tokens first and clears combat when you tap <strong>End turn</strong>.
      </p>
    </td>
    <td width="50%" valign="top">
      <h3>Board View and Modifiers</h3>
      <p>
        Switch <strong><code>List | Board</code></strong> to show a 2-per-row artwork grid (expanding up to 6 columns on foldables and tablets) sorted by combat keyword (<em>Flying</em>, <em>Haste</em>, <em>Vigilance</em>, <em>Lifelink</em>, and more). Tap any tile to adjust quantity, attackers, taps, or sacrifices directly beside the card, or tap <strong>Flip</strong>, <strong>Clear</strong>, and <strong>End turn</strong> right from the Board View header. Open <strong>Modifiers</strong> for <code>×2</code>–<code>×4</code> token multipliers, global <code>+P/+T</code> buffs, granted keywords, or summoning sickness tracking.
      </p>
    </td>
  </tr>
</table>

<p align="center">
  <img src="docs/wubrg-divider.svg" alt="" width="100%" />
</p>

## Import a Deck from ManaBox

1. Open your deck in **ManaBox**.
2. Tap **`⋯` → Share → Text**.
3. Select **MTG Token Tracker** from the Android Share Sheet.
   - If you copy the text instead, open the app, tap **Import**, and tap **Paste clipboard**.
4. Tap **Import & Fetch Tokens**. The app loads all tokens and artwork automatically.

**Other supported formats:** ManaBox `.csv` (uses Scryfall IDs), public deck URLs from Archidekt, Moxfield, Deckstats, and MTGGoldfish, and `.csv`, `.txt`, `.dec`, `.cod` (Cockatrice), and `.mwDeck` files.

<p align="center">
  <img src="docs/wubrg-divider.svg" alt="" width="100%" />
</p>

<details>
<summary><strong>Developer Setup and Build Instructions</strong></summary>

### Requirements
- Node.js 18 or newer
- Android Studio (to build Android APKs with Capacitor)

### Run Locally
```bash
npm install
npm run dev
```

### Build and Sync Android
```bash
npm run build
npx cap sync android
```

Open the `android/` folder in Android Studio, or run Gradle from a terminal:
```bash
cd android
./gradlew assembleDebug
```

To build a signed release APK, make an `android/keystore.properties` file (gitignored) that points to your `.jks` keystore. Then run `./gradlew assembleRelease`.

</details>

<br />

## Privacy and Legal

- **Privacy:** The app saves all decks and board states locally on your device. It does not collect accounts, analytics, or personal data.
- **Wizards of the Coast Fan Content Policy:** MTG Token Tracker is unofficial Fan Content permitted under the Wizards of the Coast Fan Content Policy. Not approved/endorsed by Wizards. Portions of the materials used are property of Wizards of the Coast. ©Wizards of the Coast LLC.
- **Card Data and Artwork:** This app uses the [Scryfall API](https://scryfall.com/).
