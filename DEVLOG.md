# Verse Industrial OS — Development Log

A living feature tracker and changelog for **Verse Industrial OS** (Star Citizen Live 4.10.3 MFD).

---

## Feature Tracker

### Shipped
- [x] **Multi-Leg Route & Load Planner (Tab 1):** Supports Cargo Trade, Haul Contracts, and Mining / Salvage legs with live net profit previews and a 50% wallet-risk rule indicator[cite: 1, 2].
- [x] **Box Tetris & LIFO Hold Allocator:** Breaks cargo into crate sizes (`32`, `24`, `16`, `8`, `4`, `2`, `1` SCU), computes tractor/ATLS lift counts, flags bay crate-footprint mismatches, and stages drops by unload stop order (`Drop #1`–`#4`)[cite: 1, 2, 3].
- [x] **Pre-Flight Hangar & Loadout Checklist:** Collapsible pre-sortie checklist with built-in and custom items, ready counter, **All Ready**, and **Reset Sortie** controls[cite: 1, 2, 3].
- [x] **Deadhead / Empty Hold Filler Finder:** Collapsible drawer recommending profitable cargo for remaining free SCU within a safe capital budget[cite: 1, 2].
- [x] **Quantum Fuel & Jump Estimator:** Collapsible calculator estimating Quantum Fuel draw, single-tank headroom, and refuel stops based on hull class, leg count, SCU payload, hop distance, and safety reserve[cite: 1].
- [x] **Pirate / Hazard Advisory & Alternate Stops:** Collapsible threat check flagging contraband/NQA exposure, high-risk POIs, and multi-stop circuits, paired with 1-click alternate drop terminals[cite: 1].
- [x] **Haul & Industrial Ledger + Crew Split (Tab 2):** Tracks completed runs, cumulative net profit, total SCU, average trade ROI, and best profit/SCU, with CSV/JSON export, JSON import, and a crew payout split slider with quick-copy transfer amounts[cite: 1, 2].
- [x] **Market, UEX Sync & Firebase Crew Sync (Tab 3):** Includes UEX Corp API sync with a 6-second timeout circuit breaker, cached snapshot fallback, manual price overrides, **Copy New UEX Entries (data.js)** export, and real-time Firebase room sync (SSE + REST) with 1-click invite links/codes (`#crew=` / `CREW-INVITE://`) while keeping wallets and UEX tokens local[cite: 1, 2].
- [x] **Refinery, Salvage Relay & Waypoints (Tab 4):** Includes salvage hull presets, 1-click wreck presets, RMC/CM/loot valuation, direct hauler route transfer, refinery work order countdowns across Stanton, Pyro, and Nyx stations (with all 9 official refining methods and optional chime), and a shared crew waypoint notebook[cite: 1, 2, 3].
- [x] **Fleet & Custom Ship Builder (Tab 5):** Provides 15 built-in 4.10.3 hulls (with the 720 SCU **RSI Galaxy (Cargo Module)** as a standard base hull) plus a custom multi-zone cargo grid builder[cite: 1, 2, 3].
- [x] **MFD Boot Splash & Documentation Links:** Skippable boot-up diagnostic overlay styled to the active manufacturer theme (`GATAC`, `RSI`, `DRAKE`, `MISC`, `CRUSADER`, `ARGO`, `ANVIL`) alongside links to `VerseIndustrialOS_Operator_Manual.pdf` and `Firebase_Multicrew_Server_Quick_Start.pdf`[cite: 1, 2, 4].

## [v1.1.0]

### Added
* **Progressive Web App (PWA) Support:** Added `manifest.webmanifest` and network-first `sw.js` Service Worker (with `PWA_CONFIG` in `data.js`) so users can install Verse Industrial OS as a standalone desktop or mobile MFD window while keeping regular web URL access fully intact.
* **Custom Web Audio MFD Sound Profiles:** Replaced the single refinery chime with a zero-dependency Web Audio synthesizer (`app.js`) supporting four selectable profiles (`TACTICAL`, `INDUSTRIAL`, `ALIEN`, `MUTED`) and distinct cues for refinery completions, crew waypoint/sync pings, contraband/high-risk warnings, and completed haul/salvage logs.
* **Inline Header Audio Controls:** Added the SFX profile dropdown and **Test** preview button inline next to the `MFD:` theme selector in `index.html`.
* **PWA Update Notifications:** Added an `updatefound` listener to the Service Worker registration in `app.js` that surfaces a toast notification when a newer build is ready to load.

### Fixed
* **Missing Script Include (`index.html`):** Restored `<script src="app.js"></script>` immediately after `<script src="data.js"></script>` to resolve the boot splash `dismissBootSplash is not defined` reference error.
* **SFX Selector Layout (`index.html`):** Moved the audio profile selector and `Test` button inside the top header flex container so it sits cleanly inline beside the theme selector instead of rendering as a full-width banner row.

### Maintenance Notes
* When adding or removing static assets, update `PWA_CONFIG.APP_SHELL` and bump `PWA_CONFIG.CACHE_NAME` in `data.js` (e.g., `verse-industrial-os-v2`) so installed PWAs refresh cleanly.
---

## Changelog

### Recent Fixes & Refinements
- Added the **Quantum Fuel & Jump Estimator** and **Pirate / Hazard Advisory & Alternate Stops** drawers to Tab 1, with safe fallbacks in `populateDatalists()` and `refreshLocationDatalist()` to keep commodity and location dropdowns working[cite: 1, 2, 3].
- Added a skippable MFD boot-up splash sequence in `index.html`, `styles.css`, and `app.js` that adapts to the active manufacturer theme[cite: 1, 2, 4].
- Simplified **RSI Galaxy (Cargo Module)** to a 720 SCU base hull by removing the extra rear-bay toggle and auto-syncing built-in hulls in `loadState()`[cite: 1, 2].
- Completed and restored `app.js` initialization after a truncation issue so pre-flight controls, theme switching, and hull selection load cleanly[cite: 2].
