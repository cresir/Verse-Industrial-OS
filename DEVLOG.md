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

### In Progress / Planned Backlog
- [ ] **Repository `README.md`:** Add project overview, setup instructions, and links to live deployment and bundled PDF guides.
- [ ] **Multi-Stop Circuit Summary Strip:** Surface total queued SCU, leg count, and combined net profit across all stops at a glance.
- [ ] **Expanded Jump / Refuel Rules:** Refine multi-system jump and refuel planning if needed.
- [ ] **Dedicated Navigation / Threat Tab (Optional):** Consider moving fuel and threat/alternate-route tools to a dedicated tab if Tab 1 becomes too crowded[cite: 1].

---

## Changelog

### Recent Fixes & Refinements
- Added the **Quantum Fuel & Jump Estimator** and **Pirate / Hazard Advisory & Alternate Stops** drawers to Tab 1, with safe fallbacks in `populateDatalists()` and `refreshLocationDatalist()` to keep commodity and location dropdowns working[cite: 1, 2, 3].
- Added a skippable MFD boot-up splash sequence in `index.html`, `styles.css`, and `app.js` that adapts to the active manufacturer theme[cite: 1, 2, 4].
- Simplified **RSI Galaxy (Cargo Module)** to a 720 SCU base hull by removing the extra rear-bay toggle and auto-syncing built-in hulls in `loadState()`[cite: 1, 2].
- Completed and restored `app.js` initialization after a truncation issue so pre-flight controls, theme switching, and hull selection load cleanly[cite: 2].
