# Verse Industrial OS // Star Citizen Live 4.10.3 MFD

A browser-based industrial multi-function display (MFD) for **Star Citizen** (`LIVE 4.10.3`) focused on cargo hauling, LIFO/Box Tetris hold planning, refinery timers, salvage relay, and real-time multicrew coordination[cite: 1, 2].

## Live App & Field Guides

* **Live MFD (GitHub Pages):** `https://cresir.github.io/Verse-Industrial-OS/`
* **Operator's Field Manual:** `VerseIndustrialOS_Operator_Manual.pdf`[cite: 1]
* **Firebase Multicrew Server Quick Start:** `Firebase_Multicrew_Server_Quick_Start.pdf`[cite: 1]

---

## Key Features

* **1. Route & Load Planner:** Plan Cargo Trade, Haul Contracts, and Mining / Salvage legs with live net-profit previews, a 50% wallet-risk indicator, Box Tetris crate splits (`32` down to `1` SCU), bay crate-footprint checks, LIFO hold visualization, a Pre-Flight Hangar Checklist, a Deadhead Filler Finder, a Quantum Fuel & Jump Estimator, and Pirate / Hazard advisories with 1-click alternate drop terminals[cite: 1, 2, 3].
* **2. Haul & Industrial Ledger:** Track completed runs, cumulative net profit, total SCU, average trade ROI, and best profit/SCU, export CSV/JSON or import JSON backups, and split payouts across crewmates with quick-copy transfer amounts[cite: 1, 2].
* **3. Market, UEX & Crew Sync:** Sync commodity and terminal data from UEX Corp (with a 6-second timeout circuit breaker, cached snapshot fallback, manual price overrides, and a `data.js` patch entry exporter) and sync shared routes, timers, salvage batches, waypoints, and logs over Firebase Realtime Database via 1-click invite links or codes[cite: 1, 2].
* **4. Refinery & Salvage:** Track refinery work orders across Stanton, Pyro, and Nyx stations (with all 9 official refining methods, live countdowns, and optional audio chime), log scraped RMC and munched CM batches with hull/wreck presets to transfer into the hauler route or record direct sales, and pin shared crew waypoints[cite: 1, 2, 3].
* **5. Fleet & Ship Builder:** Switch across 15 built-in `4.10.3` hulls (including the 720 SCU `RSI Galaxy (Cargo Module)`) or build custom multi-zone cargo grids with unload priorities and physical max crate limits[cite: 1, 2, 3].
* **MFD Boot Splash & Themes:** Includes a skippable boot-up diagnostic screen and seven manufacturer themes (`GATAC`, `RSI`, `DRAKE`, `MISC`, `CRUSADER`, `ARGO`, `ANVIL`)[cite: 1, 2, 4].

---

## Project Structure

* `index.html` — MFD layout, navigation tabs, modals, drawers, and PDF guide links[cite: 1].
* `styles.css` — Manufacturer theme variables, HUD card styling, and boot splash animations[cite: 1, 4].
* `data.js` — Built-in hulls, commodity catalog, terminals, refinery stations/methods, salvage presets, and storage keys[cite: 3].
* `app.js` — State persistence, Box Tetris & LIFO allocator, fuel/threat/deadhead helpers, refinery/salvage workflows, UEX sync, and Firebase SSE/REST crew sync[cite: 2].

---

## Privacy & Local Storage

Your liquid wallet balance, UEX API token, and local overrides are stored in your browser's `localStorage` rather than pushed to shared crew rooms[cite: 1, 2]. When using Firebase Crew Sync, only your selected room's operational state (such as active ship, route queue, ledger, refinery orders, salvage batches, and crew waypoints) is shared with crewmates who have your database URL and room code[cite: 1, 2].
