<div align="center">

# VALÉORIN

### The Art of Precision

**An intelligent, interactive 3D jewellery design studio**

[Live deployment](https://valeorin.debnathsoumili782.workers.dev/) · [Features](#features) · [Local setup](#local-development) · [Architecture](#architecture)

</div>

<p align="center">
  <img src="assets/images/collections/rings/stacks/bridal-couture/bridal-49.webp" width="46%" alt="VALÉORIN bridal ring stack catalogue design">
  <img src="assets/images/explore/necklaces.webp" width="46%" alt="VALÉORIN luxury necklace collection">
</p>

## Overview

VALÉORIN is a jewellery design and exploration portfolio project that brings together a luxury catalogue, a parametric 3D ring studio, customisation controls, indicative price estimation, and AI-enhanced catalogue photography.

Its emerald-and-champagne visual identity unifies design discovery and personal jewellery creation. Visitors can build a ring stack, inspect it in 3D, save an editable design, and request a realistic 2D concept image without installing local AI software.

## Features

### Interactive 3D design studio

- Ring and bridal stack libraries with reusable main rings and complementary bands.
- Interactive rotation and zoom, configurable stack order, and editable designs.
- Metal and purity selection, gemstone and cut options, and size controls.
- Dimensions, engraving where supported, and an indicative budget estimator.
- Hinged locket design workflow for supported pendant styles.

### Jewellery collections

Browse seven categories: **Rings, Earrings, Necklaces, Bracelets, Bangles, Pendants and Brooches**. Category pages provide design discovery and category-specific options; the full parametric 3D editing workflow focuses on rings and supported lockets.

### My Atelier

- Save designs with their editable configuration and estimated price.
- Reopen saved ring designs in Studio; duplicate or delete them.
- Save a browser-rendered preview or request a catalogue-style AI concept photograph.
- Designs and images are stored in the current browser; no account or cross-device sync is required or provided.

### AI catalogue photography

The hosted photo endpoint uses **FLUX.2 Klein 9B** on Cloudflare Workers AI. The actual customised 3D ring design is captured as a reference image and converted into a **1152 × 768** concept photograph.

The AI preview is an illustration of the design, not a manufacturing specification or a guarantee of identical gemstone geometry. The original editable configuration is retained separately.

The public demonstration has a shared limit of **5 AI attempts per UTC day** and **4 attempts per network/IP per UTC day**, subject to the account's remaining Cloudflare free quota. Failed AI attempts may consume the application limit. Standard editing and browser previews remain available without using AI quota.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Interface | HTML, CSS, JavaScript, Lucide icons |
| 3D rendering | Three.js, WebGL, parametric geometry |
| Catalogue and estimates | JSON datasets, JavaScript |
| Personal design storage | Browser storage, IndexedDB |
| Local development | Python HTTP server and Cloudflare REST bridge |
| Hosted API | Cloudflare Workers, Workers AI, Turnstile, SQLite-backed Durable Object |
| Version control and tests | Git, GitHub, pytest, Node.js test runner |

## Architecture

```mermaid
flowchart LR
    A[Explore and Collections] --> B[3D Studio]
    B --> C[Editable design]
    B --> D[Actual rendered reference]
    D --> E[Secure Cloudflare Worker]
    E --> F[Turnstile and daily quota]
    F --> G[FLUX.2 Klein 9B]
    G --> H[2D catalogue concept]
    C --> I[My Atelier]
    H --> I
```

The public frontend and photo endpoints share one origin. The Worker validates requests, verifies Turnstile, reserves a daily attempt, and invokes Workers AI through its server-side binding. No personal API token is exposed in browser JavaScript. The Worker does not persist reference images or generated photographs in its quota database.

## Local development

Prerequisites: Python 3, Git, and (for deployment and Worker tests) a supported Node.js and npm installation.

```powershell
git clone <your-repository-url>
cd VALEORIN
python tools/atelier_server.py --port 8001 --preview-only
```

Open **http://localhost:8001/**. The preview-only server supports browsing and local design functionality without AI credentials.

For local AI photography, run without `--preview-only`:

```powershell
python tools/atelier_server.py --port 8001
```

The local server reads credentials from its environment or asks for them interactively. It uses the earlier locally verified FLUX.2 Klein 9B workflow; the public Worker uses FLUX.2 Klein 9B. Never expose the development server publicly.

## Testing and deployment

```powershell
npm ci
python -m pytest -q
node --test tests/cloud-worker.test.mjs
python tools/build_public.py
npx wrangler deploy --dry-run
npx wrangler deploy
```

Configure a production Managed Turnstile widget for the deployed hostname. The public site key belongs in `wrangler.toml`; store the secret separately:

```powershell
npx wrangler secret put TURNSTILE_SECRET
```

Only the allowlisted, tracked frontend is packaged as deployment assets. The Python tools, Git metadata, virtual environment, archives, and secrets are excluded from the hosted website. Keep Workers on the Free plan to avoid paid usage; the shared free allowance can be exhausted before the application cap.

The Worker endpoint uses `GET /api/atelier/status` for availability and `POST /api/atelier/refine` for authenticated-challenge image requests. Local tests exercise mocked inference and verification, not the live hosted service.

## Limitations

- AI photos are illustrative previews; they may alter gemstone types, metal colours, shapes, or other design details. Use the original editable 3D design or Studio preview for design fidelity.
- Estimates are indicative, not a live purchase offer or certified jewellery valuation.
- Browser-saved designs are specific to the browser and website origin.
- The hosted AI feature is subject to the shared daily quota and service availability.
- The project is a design and portfolio demonstration, not an e-commerce checkout or manufacturing CAD system.

---

<div align="center">

**Designed and developed by Soumili Debnath**

VALÉORIN · The Art of Precision

</div>

