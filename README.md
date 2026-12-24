<div align="center">

  <h1>💎 VALÉORIN</h1>
  <h3><em>The Art of Precision</em></h3>

  <p><strong>Intelligent 3D Jewellery Design Studio</strong></p>
  <p>Where fine jewellery meets interactive 3D design and AI-powered catalogue photography.</p>

  <a href="https://valeorin.debnathsoumili782.workers.dev/"><img alt="Explore the live studio" src="https://img.shields.io/badge/EXPLORE_LIVE_STUDIO-083C2E?style=for-the-badge&logo=cloudflare&logoColor=EACB89"></a>
  <a href="https://github.com/debnathsoumili782-ui/VALEORIN"><img alt="GitHub repository" src="https://img.shields.io/badge/GITHUB_REPOSITORY-191919?style=for-the-badge&logo=github&logoColor=EACB89"></a>

  <br>

  <img alt="Portfolio release v1.0" src="https://img.shields.io/badge/Version-1.0-C8A567?style=flat-square">
  <img alt="Three.js" src="https://img.shields.io/badge/Three.js-3D_Rendering-083C2E?style=flat-square&logo=threedotjs&logoColor=white">
  <img alt="FLUX.2 Klein 9B" src="https://img.shields.io/badge/AI-FLUX.2_Klein_9B-C8A567?style=flat-square">
  <img alt="Cloudflare Workers" src="https://img.shields.io/badge/Cloudflare-Workers-083C2E?style=flat-square&logo=cloudflare&logoColor=white">

  <br><br>

  <img src="assets/images/explore/rings.webp" width="92%" alt="VALÉORIN jewellery collection artwork">

  <br><br>

  [Live Demo](https://valeorin.debnathsoumili782.workers.dev/) · [Features](#-signature-features) · [Collections](#-the-collections) · [Architecture](#-system-architecture) · [Getting Started](#-getting-started)

</div>

---

## ✨ The Vision

**VALÉORIN** is an interactive jewellery design and exploration platform built to make the experience of creating bespoke jewellery accessible through a browser.

Explore a luxury-inspired catalogue, select precious metals and gemstones, arrange a custom ring stack, inspect the result in three dimensions, and transform your design into an AI-generated catalogue-style concept photograph.

Inspired by the elegance of emerald silk, luminous gemstones and champagne gold, VALÉORIN brings digital craftsmanship and personal expression together in a single design experience.

> **Discover. Design. Refine. Make it yours.**

## 💍 Signature Features

| Experience | What you can do |
| :--- | :--- |
| 💎 **Interactive 3D Studio** | Rotate and zoom jewellery, explore parametric ring geometry and assemble custom ring stacks. |
| 🎨 **Personalisation** | Select metals, purity, gemstones, cuts and supported dimensions. |
| 💍 **Bridal & Stack Rings** | Combine main rings with complementary bands, reorder the stack and explore silhouettes. |
| 💌 **Hinged Lockets** | Customise supported hinged pendant designs. |
| ✒️ **Engraving** | Personalise supported jewellery designs with inscriptions and font options. |
| 🪙 **Indicative Price Estimate** | Explore indicative estimates based on selected design specifications. |
| 📸 **AI Catalogue Photography** | Turn a rendered 3D reference into a luxury-style photograph using FLUX.2 Klein 9B. |
| 🗂️ **My Atelier** | Save, revisit, duplicate or delete supported designs. Choose an AI concept photo or Studio preview. |
| 🛡️ **Protected AI Endpoint** | Server-side AI binding, Turnstile verification and shared daily generation limits. |

## 👑 The Collections

<p align="center">
  <a href="https://valeorin.debnathsoumili782.workers.dev/pages/collections.html"><img src="assets/images/collections/rings/stacks/bridal-couture/bridal-49.webp" width="47%" alt="Bridal ring stack collection"></a>
  <a href="https://valeorin.debnathsoumili782.workers.dev/pages/necklaces.html"><img src="assets/images/explore/necklaces.webp" width="47%" alt="Necklace collection"></a>
</p>
<p align="center">
  <a href="https://valeorin.debnathsoumili782.workers.dev/pages/earrings.html"><img src="assets/images/explore/earrings.webp" width="30%" alt="Earrings collection"></a>
  <a href="https://valeorin.debnathsoumili782.workers.dev/pages/bracelets.html"><img src="assets/images/explore/bracelets.webp" width="30%" alt="Bracelets collection"></a>
  <a href="https://valeorin.debnathsoumili782.workers.dev/pages/pendants.html"><img src="assets/images/explore/pendants.webp" width="30%" alt="Pendants collection"></a>
</p>

| Collection | Collection |
| :--- | :--- |
| 💍 [Rings & Bridal Stacks](https://valeorin.debnathsoumili782.workers.dev/pages/collections.html) | ✨ [Earrings](https://valeorin.debnathsoumili782.workers.dev/pages/earrings.html) |
| 📿 [Necklaces](https://valeorin.debnathsoumili782.workers.dev/pages/necklaces.html) | 🪄 [Bracelets](https://valeorin.debnathsoumili782.workers.dev/pages/bracelets.html) |
| 🟡 [Bangles](https://valeorin.debnathsoumili782.workers.dev/pages/bangles.html) | 💖 [Pendants](https://valeorin.debnathsoumili782.workers.dev/pages/pendants.html) |
| 🌸 [Brooches](https://valeorin.debnathsoumili782.workers.dev/pages/brooches.html) | |

The full parametric 3D design workflow focuses on rings and supported lockets. Other collections offer browsing and category-specific selection options.

## 🛠️ From Inspiration to Creation

1. **Discover** a design from the jewellery collections or open the Studio.
2. **Customise** your selected ring or supported locket using the available controls.
3. **Inspect** your design from different angles and review its indicative estimate.
4. **Save** the original design configuration in My Atelier.
5. **Capture** a Studio preview or request a catalogue-style AI concept photograph when AI is available.

<p align="center">
  <a href="https://valeorin.debnathsoumili782.workers.dev/pages/studio.html"><b>✦ Open the 3D Studio ✦</b></a>
  &nbsp; · &nbsp;
  <a href="https://valeorin.debnathsoumili782.workers.dev/pages/atelier.html"><b>✦ Visit My Atelier ✦</b></a>
</p>

## 📸 AI-Powered Catalogue Photography

The hosted application uses **FLUX.2 Klein 9B** through Cloudflare Workers AI to refine a captured render of the user's customised 3D design.

- 🖼️ AI concept photographs are generated at **1152 × 768** resolution.
- 💎 The material-aware request includes available gemstone, cut, metal and ring-level details alongside the reference image.
- 🎨 The AI is instructed to preserve the design while improving photographic lighting, reflections and finish.
- 🌿 The signature emerald backdrop gives the generated imagery a cohesive catalogue aesthetic.
- 💾 The original editable configuration is retained independently of the AI photograph.

> [!IMPORTANT]
> AI photographs are illustrative, not precision CAD renders. The model can alter gemstones, metal colours, shapes or other visual details, even with material-aware instructions. Compare the result against the original 3D design. For design fidelity, choose the Studio preview.

### ⏳ Hosted AI availability

The public portfolio demo allows **5 AI generation attempts in total per UTC day**, with a maximum of **4 attempts per network/IP per UTC day**, subject to remaining Cloudflare AI quota and service availability. Failed inference attempts may also consume the application limit. Studio editing and standard previews remain available without using AI quota.

## 🧰 Technology Stack

<div align="center">

<img alt="HTML5" src="https://img.shields.io/badge/HTML5-083C2E?style=for-the-badge&logo=html5&logoColor=white">
<img alt="CSS3" src="https://img.shields.io/badge/CSS3-083C2E?style=for-the-badge&logo=css&logoColor=white">
<img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-083C2E?style=for-the-badge&logo=javascript&logoColor=white">
<img alt="Three.js" src="https://img.shields.io/badge/Three.js-083C2E?style=for-the-badge&logo=threedotjs&logoColor=white">
<img alt="Python" src="https://img.shields.io/badge/Python-083C2E?style=for-the-badge&logo=python&logoColor=white">
<img alt="Node.js" src="https://img.shields.io/badge/Node.js-083C2E?style=for-the-badge&logo=nodedotjs&logoColor=white">
<img alt="Cloudflare" src="https://img.shields.io/badge/Cloudflare-083C2E?style=for-the-badge&logo=cloudflare&logoColor=white">
<img alt="Git" src="https://img.shields.io/badge/Git-083C2E?style=for-the-badge&logo=git&logoColor=white">

</div>

| Layer | Technologies |
| :--- | :--- |
| 🖥️ Frontend | HTML, CSS, JavaScript, Lucide icons |
| 📐 3D Rendering | Three.js, WebGL and parametric geometry |
| 🗃️ Catalogue & Estimation | JSON datasets, JavaScript |
| 💾 Personal Storage | Browser storage, IndexedDB |
| 🤖 AI Inference | FLUX.2 Klein 9B, Cloudflare Workers AI |
| ☁️ Hosting & API | Cloudflare Workers, static assets, Wrangler |
| 🔐 Request Protection | Turnstile, rate limiting, SQLite-backed Durable Object |
| 🧪 Testing & Build | Python, pytest, Node.js test runner |
| 🌿 Version Control | Git and GitHub |

## 🏗️ System Architecture

```mermaid
flowchart TD
    A["Explore & Jewellery Collections"] --> B["Interactive 3D Studio"]
    B --> C["Editable design configuration"]
    B --> D["Rendered jewellery reference"]
    D --> E["AI photo request + material details"]
    E --> F["Cloudflare Worker"]
    F --> G["Turnstile + rate limits + daily quota"]
    G --> H["FLUX.2 Klein 9B"]
    H --> I["Catalogue-style concept photo"]
    C --> J["My Atelier"]
    I --> J
    D --> J
    J --> K["Browser-local storage"]
    classDef emerald fill:#083C2E,stroke:#C8A567,color:#FFFFFF;
    classDef gold fill:#EACB89,stroke:#9C7838,color:#13241C;
    class B,F,H,J emerald;
    class C,I,K gold;
```

The frontend and hosted API share one origin. The Worker checks request data, verifies Turnstile, reserves a quota attempt and invokes Workers AI through a server-side binding. AI credentials remain outside browser JavaScript. The quota database tracks generation limits, not jewellery photographs.

## 📁 Project Structure

```text
VALEORIN/
├── assets/                       # Catalogue imagery, fonts and visual assets
├── css/                          # Interface, Studio and collection styling
├── data/
│   ├── collections/              # Jewellery catalogue datasets
│   └── studio/                   # Design references and pricing data
├── js/
│   ├── studio/                   # 3D design, customisation and Atelier logic
│   └── ui/                       # Navigation and catalogue interactions
├── pages/                        # Explore, collections, Studio and My Atelier
├── tests/                        # Python and Worker tests
├── tools/
│   ├── atelier_flux.py          # Local FLUX integration
│   ├── atelier_server.py        # Local server
│   └── build_public.py          # Allowlisted deployment asset builder
├── worker/
│   └── atelier-worker.mjs        # Hosted photo API and quota handling
├── index.html                    # Landing page
├── package.json
├── wrangler.toml                 # Cloudflare Worker configuration
└── README.md
```

## 🚀 Getting Started

### 1. Clone the project

Prerequisites: Git, Python 3, and a supported Node.js/npm installation for Worker testing and deployment.

```powershell
git clone https://github.com/debnathsoumili782-ui/VALEORIN.git
cd VALEORIN
```

### 2. Run the browser preview

```powershell
python -m http.server 8000
```

Open [http://localhost:8000/](http://localhost:8000/).

The standalone frontend supports browsing, design editing and standard previews without AI credentials. For hosted AI generation, use the [live demo](https://valeorin.debnathsoumili782.workers.dev/) or configure your own Cloudflare deployment.

### 3. Test the project

```powershell
python -m pip install pytest
npm.cmd ci
python -m pytest -q
node --test tests/cloud-worker.test.mjs
```

**Development validation:** 10 Python tests and 6 Worker tests passed during development. Worker tests use mocked inference and verification; they do not guarantee the visual accuracy of live AI photographs.

### 4. Deploy your own Cloudflare Worker

Configure your own Cloudflare account, Worker hostname and production Turnstile widget. Update the public hostname and public Turnstile site key in `wrangler.toml` for your deployment. Keep the Turnstile secret outside Git.

```powershell
npx.cmd wrangler login
python tools/build_public.py
npx.cmd wrangler deploy --dry-run
npx.cmd wrangler secret put TURNSTILE_SECRET
npx.cmd wrangler deploy
```

The asset builder packages tracked, allowlisted frontend files rather than the entire repository. Python development tools, archives, virtual environments, and secrets are excluded from hosted assets. Review Cloudflare plan limits and usage before deploying.

## 🔒 Privacy & Responsible Use

- My Atelier saves designs in the current browser. No account, cloud design storage or cross-device synchronisation is provided.
- AI generation sends the rendered jewellery reference and relevant design details to the hosted AI service.
- API credentials and Turnstile secrets must never be committed to GitHub or included in public JavaScript.
- Jewellery estimates are indicative, not certified valuations or purchase offers.
- VALÉORIN is a portfolio and design exploration project, not a commercial checkout system or manufacturing-grade CAD platform.

---

<div align="center">

  <h3>✦ Designed & Developed by Soumili Debnath ✦</h3>

  <a href="https://github.com/debnathsoumili782-ui"><img alt="Soumili Debnath on GitHub" src="https://img.shields.io/badge/GitHub-Soumili_Debnath-083C2E?style=for-the-badge&logo=github&logoColor=white"></a>

  <p>Made with curiosity, creativity and a love for fine design.</p>

  <p>⭐ If you enjoyed exploring VALÉORIN, consider starring the repository.</p>

  <strong>VALÉORIN</strong><br>
  <em>The Art of Precision</em>

</div>
