# Field Weather Dashboard — Proof of Concept

A lightweight, static, **interactive weather report** for field personnel. Built with HTML/CSS/JS so you can deploy on **GitHub Pages** with zero servers. Uses the free **Open‑Meteo** API (no key required).

## Features
- Region selector with preset SoCal areas + “Use my location”
- Current snapshot (temp, wind, humidity, UV proxy)
- Next 24h line chart (temperature, wind, precipitation probability) — Chart.js via CDN
- 7‑day outlook cards with simple risk badges
- Operational risk banding panel (heat/wind/UV/precip + composite)
- Mini Leaflet map to confirm the selected location
- Accessible & responsive design

> ⚠️ **Note:** Risk logic is a trivial heuristic for demo only. Customize the band thresholds and composite logic in `script.js` to match your internal playbooks.

## Quick Start (GitHub Pages)
1. Create a new repo (e.g., `weather-poc`) and upload these files at the repo root.
2. Commit & push.
3. In the repo settings → **Pages** → Source: **Deploy from a branch**, Branch: `main` (or `master`) → `/root` → Save.
4. Wait ~1–2 minutes, then open the Pages URL.
5. Test on desktop & mobile.

## Customize
- **Regions**: Edit the `regions` array at the top of `script.js` to add/rename preset regions (lat/lon).
- **Safety links**: Replace links in the “Safety Notes” card with your internal SOPs or LMS modules.
- **Risk bands**: Tweak `riskBadge()`, `band()`, and `compositeLevel()` thresholds to align to your risk matrix.
- **Branding**: Swap `assets/header.jpg` and `assets/icon.png` and adjust colors in `styles.css`.

## Why Open‑Meteo?
- No API key, good CORS, friendly for GitHub Pages.
- Hourly + daily forecasts with temp, wind, precip, UV, etc.
- If you prefer the US NWS API, replace the fetch in `script.js` with your own builder (API is geospatial & zone-based).

## Roadmap Ideas
- Add NWS alert banners per region.
- Add wildfire weather metrics (e.g., RH min, Haines Index) if your provider supports it.
- Add CSV/PDF export for email blasts.
- Add “crew presets” that pre-load multiple regions.

---

© Your Company. Internal POC only.
