# MTG Token Tracker — User Guide

This guide explains every feature and control in **MTG Token Tracker**. All steps use short, direct instructions so you can find answers quickly at a Commander table.

> You can also open this guide inside the app at any time: tap the **Book icon** in the top-right corner of the **Deck List** screen.

---

## Contents

1. [Quick Start and Navigation](#1-quick-start-and-navigation)
2. [Deck List and Importing Decks](#2-deck-list-and-importing-decks)
3. [Token Catalog](#3-token-catalog)
4. [Field Combat and Tapping](#4-field-combat-and-tapping)
5. [Board View and Direct Card Controls](#5-board-view-and-direct-card-controls)
6. [Board Modifiers](#6-board-modifiers)
7. [Custom Token Set Art](#7-custom-token-set-art)
8. [Screen Timer and Multi-Screen Layouts](#8-screen-timer-and-multi-screen-layouts)
9. [Control Icon Legend](#9-control-icon-legend)

---

## 1. Quick Start and Navigation

MTG Token Tracker uses three main screens:

| Screen | Purpose |
| --- | --- |
| **Deck List** | Import decks, select the active deck, customize token set art, open the User Guide, and set the Screen Timer. |
| **Catalog** | Add tokens to play, remove tokens, search or filter tokens, and reset all quantities for a new game. |
| **Field** | Manage Ready, Attacking, and Tapped tokens in **List** view, or show opponents an ability-sorted **Board View**. |

- Swipe left or right on any screen to move between screens, or tap a tab in the bottom navigation bar.
- The app saves all decks, artwork, and battlefield states locally on your device. After you import a deck on Wi-Fi, you can play offline.

---

## 2. Deck List and Importing Decks

<p align="center">
  <img src="./screenshots/portrait-decks.png" alt="Deck List screen controls" width="280" />
</p>

### Import from ManaBox (Fastest)
1. Open your deck in **ManaBox**.
2. Tap **`⋯` → Share → Text**.
3. Select **MTG Token Tracker** in the Android Share Sheet.
4. Tap **Import & Fetch Tokens**. The app fetches every unique token from Scryfall and opens the Catalog.

### Other Import Methods
Tap **+ Import** in the top-right corner of **Deck List** and choose a tab:
- **Paste:** Paste a text decklist, or tap **Paste clipboard**.
- **URL:** Paste a public **Archidekt**, **Moxfield**, **Deckstats**, or **MTGGoldfish** deck link.
- **File:** Upload `.csv` (ManaBox exports with Scryfall IDs), `.txt`, `.dec`, `.cod` (Cockatrice), or `.mwDeck` files.

### Deck Card Controls
- **Tap the deck card:** Select the deck and open its **Catalog**.
- **Gear icon (`⚙`):** Open **Token Art Settings** for that deck.
- **Refresh icon (`↻`):** Re-fetch tokens from Scryfall after you edit your decklist.
- **Trash icon:** Delete the deck from your device.
- **Pill badge:** Shows the total unique tokens in the deck and the total tokens currently in play.

---

## 3. Token Catalog

<p align="center">
  <img src="./screenshots/portrait-catalog.png" alt="Token Catalog screen controls" width="280" />
</p>

Each row shows the token name, type line, rules text, a WUBRG color-identity border on the left, and a frosted Power/Toughness badge on the artwork preview.

- **Add a token:** Tap **`+`**. If a Token Multiplier (`×2`–`×4`) is active, **`+`** shows that multiplier and adds that number of tokens.
- **Remove a token:** Tap **`−`**. Zero counts stay hidden while **`−`** and **`+`** keep fixed spacing to prevent wrong taps.
- **Preview full card art:** Tap the square art thumbnail on any row.
- **Search and filter:** Type in the search bar to match names, types, or keywords. Tap **All**, **On field**, **Creatures**, or **Artifacts & more** to filter the list.
- **A–Z quick-scroll rail:** When a deck has 12 or more tokens and scrolls vertically, scroll to reveal the translucent A–Z rail on the right edge. Drag along the rail to jump to any letter. The target card pulses gold and the rail hides automatically after half a second.
- **Clear all:** Tap **Clear all** twice to reset all token quantities to zero for a new game.

---

## 4. Field Combat and Tapping

<p align="center">
  <img src="./screenshots/portrait-field.png" alt="Battlefield List screen controls" width="280" />
</p>

The **Field** screen shows only tokens currently in play.

- **Compact ready rows:** While a token has no attackers or tapped copies, it stays on one compact card.
- **Declare attackers:** Tap **Add attackers** to send one ready creature into combat, or tap **All (N)** to attack with every ready copy.
- **Aligned combat rows:** When tokens attack or become tapped, the card opens into aligned **Ready**, **Attacking**, and **Tapped** rows:
  - Tap **`+`** or **`−`** on **Attacking** to adjust attackers.
  - Tap the **Skull button** on **Attacking** to remove a dead attacker from the battlefield.
  - Tap **`+`** or **`−`** on **Tapped** to tap or untap tokens without changing your attackers.
- **Universal tapping (Baylen, Convoke, Improvise, Jaheira):** Tap **Tap** on creatures, Treasures, Food, Clues, or Blood to tap tokens for abilities without sacrificing them. When summoning sickness is active, the app taps summoning-sick creatures first so ready attackers stay free.
- **Sacrifice consumables:** Tap **Sacrifice** on Treasure, Food, Clue, or Blood tokens to remove one untapped copy.
- **End turn:** Tap **End turn** to untap all attacking and tapped tokens, clear summoning sickness, and remove temporary buffs marked *Until end of turn*.

---

## 5. Board View and Direct Card Controls

<p align="center">
  <img src="./screenshots/portrait-board.png" alt="Opponent-facing Board View grid" width="260" />
  &nbsp;&nbsp;
  <img src="./screenshots/portrait-preview-controls.png" alt="Board View card preview with left controls and right modifiers" width="260" />
</p>

Switch **`List | Board`** in the top-right corner of the **Field** screen to open **Board View**.

- **Clean 2-per-row artwork grid:** Board View defaults to 2 large tiles per row on phones and expands automatically up to 6 columns on landscape screens, foldables, and tablets.
- **Automatic ability sorting:** Tokens sort automatically by combat priority (*Flying*, *Haste*, *Vigilance*, *Lifelink*, *Deathtouch*, *First strike*, *Double strike*, *Trample*, *Menace*, *Reach*, *Defender*, *Hexproof*, *Indestructible*), followed by creatures with other abilities, vanilla creatures, and artifacts.
- **Clean card badges:** Total count (`×N`), attacking (`⚔ N`), tapped (`↻ N`), and summoning-sick (`🌙`) badges sit directly below the token title bar. Power/Toughness stays in the bottom-right corner like a printed Magic card.
- **Flip 180°, Clear, and End turn:** Tap **Flip** to rotate the board for opponents across the table while keeping all header buttons upright. Tap **Clear** (twice to confirm) or **End turn** directly from the Board View header without switching back to List view.
- **Manage tokens directly from Board View:** Tap any token tile to open three uniform-height panels with zero layout shift:
  - **Left panel (`Controls`):** Always-visible **Ready**, **Attack** (with skull kill button), and **Tapped** steppers (`−` / `+`) plus **Attack all**, **Sacrifice**, or **Tap all** so every change is one tap.
  - **Center:** Unobstructed Scryfall card artwork.
  - **Right panel (`Modifiers`):** Shows active `+P/+T` buffs, granted keywords, token multipliers, and summoning sickness when enabled.

---

## 6. Board Modifiers

<p align="center">
  <img src="./screenshots/portrait-modifiers.png" alt="Board Modifiers modal controls" width="280" />
</p>

Tap **Modifiers** on either **Catalog** or **Field** to open optional tabletop tools. When any modifier is active, a summary badge appears next to the **Modifiers** button.

- **Token Multiplier (`×1`–`×4`):** For *Doubling Season*, *Anointed Procession*, *Mondrak*, or *Ojer Taq*. Every tap of **`+`** adds the selected multiplier.
- **Creature Anthem & Buffs:** Adjust global **Power** and **Toughness** or tap a preset (`+1/+1`, `+2/+2`, `+3/+3`). Buffed P/T and total combat damage update immediately across Field List, Board View, and Card Preview.
- **Grant Keywords:** Select keywords (*Trample*, *Flying*, *Haste*, *Vigilance*, *Lifelink*, *Deathtouch*, *First strike*, *Double strike*, *Menace*, *Indestructible*) to apply to all creature tokens.
- **Clear buffs automatically on End turn:** Enable this option for temporary pump spells such as *Craterhoof Behemoth* or *Overrun*.
- **Track Summoning Sickness:** Enable this option so newly created non-Haste creatures enter sick and cannot attack until your next turn. Tapping **End turn** wakes all sick tokens.
- **Reset all:** Tap **Reset all** in the top-right corner of the drawer to clear all active modifiers at once.

---

## 7. Custom Token Set Art

1. Open **Deck List** and tap the **Gear icon (`⚙`)** on any deck card.
2. Scroll or search for a token (decks with 12 or more tokens include the A–Z quick-scroll rail).
3. Tap the token to load all available Scryfall printings.
4. Tap any printing to apply it immediately. Your active token counts on the battlefield remain unchanged.

---

## 8. Screen Timer and Multi-Screen Layouts

- **Screen Timer:** Tap the **Sun/Moon icon** in the **Deck List** header (or inside **Modifiers**). Select **Off**, **15m**, **30m**, **60m**, or **Always** to keep your screen awake during Commander games. Timed modes reset automatically whenever you tap the screen, then allow sleep if left idle after a game.
- **Landscape, Foldables, and Tablets:** Rotate your phone or unfold a foldable screen at any time. Deck List, Catalog, and Field List expand cleanly up to 2–4 columns, Board View expands up to 6 columns, and the active tab stays locked in place during rotation or folding.

---

## 9. Control Icon Legend

| Control / Icon | Action |
| --- | --- |
| **Book icon** | Open the integrated User Guide on Deck List |
| **Sun / Moon icon** | Configure the Screen Awake Timer (`Off` / `15m` / `30m` / `60m` / `Always`) |
| **Gear icon (`⚙`)** | Pick custom Scryfall set art for any token in a deck |
| **Sparkles (`Modifiers`)** | Open Token Multipliers, Anthems, Keywords, and Summoning Sickness |
| **Crossed Swords (`⚔`)** | Attacking creatures count / Declare attackers |
| **Skull** | Remove one dead attacking creature from play |
| **Circular Arrow (`↻`)** | Tapped tokens for *Baylen*, *Convoke*, *Improvise*, or *Jaheira* |
| **Flame** | Sacrifice one untapped Treasure, Food, Clue, or Blood token |
| **Moon (on token)** | Summoning-sick creature count |
| **Flip** | Rotate Board View 180° for opponents while keeping top buttons upright |
