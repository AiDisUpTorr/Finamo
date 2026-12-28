<div align="center">

<!-- ==================== ANIMATED GLASSMORPHIC HERO ==================== -->
<img src="./assets/finamo-hero.svg" alt="Finamo — Let Money Work For You" width="100%" />

<br />

# **Finamo**

**Let Money Work For You** — *Expense · Budget · Invest*

<p>
  <a href="https://github.com/AiDisUpTorr/Finamo"><img src="https://img.shields.io/badge/Platform-Web%20SSR%20%7C%20iOS%20%7C%20Android-0f172a?style=for-the-badge&labelColor=091124&color=38bdf8" alt="Platform" /></a>
  <a href="#monolithic-architecture-infrastructure"><img src="https://img.shields.io/badge/Architecture-Monolithic%204--Layer-0f172a?style=for-the-badge&labelColor=091124&color=a78bfa" alt="Architecture" /></a>
  <a href="#about-finamo"><img src="https://img.shields.io/badge/Privacy-Zero%20Bank%20Scraping-0f172a?style=for-the-badge&labelColor=091124&color=34d399" alt="Privacy" /></a>
  <a href="#agentic-coding-workflow"><img src="https://img.shields.io/badge/Built%20With-Visual%20Studio%20Code-0f172a?style=for-the-badge&labelColor=091124&color=edd9b0" alt="VS Code" /></a>
</p>

<p>
  <a href="#live-ui-preview"><b>Live UI</b></a> ·
  <a href="#about-finamo"><b>About</b></a> ·
  <a href="#monolithic-architecture-infrastructure"><b>Architecture</b></a> ·
  <a href="#agentic-coding-workflow"><b>Agentic Dev</b></a> ·
  <a href="#future-updates--roadmap"><b>Roadmap</b></a> ·
  <a href="#quick-start"><b>Run Locally</b></a>
</p>

</div>

---

<a id="live-ui-preview"></a>

## **Live UI Preview**

> **Click the Finamo interface below to open the deployed app.** *(Replace the `href` with your live production URL after deploying to Vercel / Cloudflare Pages / Render / VPS.)*

<div align="center">
  <!-- Glassmorphic browser bezel matching the obsidian grid theme -->
  <a href="https://github.com/AiDisUpTorr/Finamo" target="_blank" rel="noopener noreferrer">
    <img src="./assets/finamo-ui-frame-top.svg" alt="Finamo Deployed UI Frame" width="100%" />
    <img src="./assets/finamo-ui-preview.jpg" alt="Finamo — Let Money Work For You Web UI (Finamo Command, Focus Mix, Health Arc)" width="100%" />
  </a>
</div>

<br />

---

<a id="about-finamo"></a>

## **About Finamo**

<div align="center">
  <img src="./assets/finamo-about.svg" alt="About Finamo — Problem, Target Users, EBI Loop, Reliability and Security Guardrails" width="100%" />
</div>

<br />

<details open>
<summary><b>1. Real-World Problem Finamo Solves — The EBI Solution</b></summary>

- **Passive Bill Tracking Trap:** Most expense apps act like digital receipts—showing users where money already went after bills pile up, without connecting daily spending to net worth.
- **Asset vs. Liability Blindness:** Everyday earners struggle to see how recurring outflows erode liquidity and increase liability risk over time.
- **The EBI Solution (Expense · Budget · Invest):** Finamo enforces an active three-step behavioral loop inspired by Warren Buffett's capital-discipline principles:
  1. **Expense (E):** Log and categorize daily outflows and recurring bills to spot cash-flow leaks early.
  2. **Budget (B):** Set monthly category limits with custom alert thresholds (`alert_threshold_pct`) across needs, wants, and liquid reserves to stay cash-flow positive.
  3. **Invest (I):** Redirect monthly surplus into compounding assets while tracking Asset vs. Liability balance (`Health Arc`: **Compounding · Protected · Liquid Reserve**).

</details>

<details>
<summary><b>2. Target Consumers</b></summary>

- **Young Professionals, Students & First-Time Wealth Builders:** Moving from paycheck-to-paycheck spending toward structured emergency reserves and equity investing.
- **Freelancers & Global / Multi-Currency Earners:** Managing income and expenses across currencies (`₹`, `$`, `€`, `£`, `¥`) inside a distraction-free command dashboard (**Finamo Command**) instead of complex spreadsheets.
- **Privacy-Conscious Individuals:** Wanting manual, intentional financial control without linking live bank credentials to third-party data aggregators or ad-driven fintech apps.

</details>

<details>
<summary><b>3. Financial & Economic Reliability</b></summary>

- **Deterministic Accounting & Typed Contracts:** Strict server-side validation (**FastAPI / Pydantic**) paired with strongly typed TypeScript API contracts (`DashboardSummary`, `ExpenseStats`, `BudgetsResponse`, `WealthOverview`) ensures consistent monthly aggregations, category rollups, and net-worth calculations across web and mobile.
- **Proactive Risk Guardrails:** Built-in budget threshold alerts (`alert_threshold_pct`), due-day tracking on liabilities, and **Focus Mix** indicators translate raw numbers into actionable solvency signals before overspending turns into debt.
- **Low-Dependency, Auditable Architecture:** Zero heavy UI/chart bloat—custom SVG visualizations and straightforward REST endpoints keep latency low, calculations transparent, and regression testing via `pytest` deterministic.

</details>

<details>
<summary><b>4. Data Safety, Privacy & Security Guardrails</b></summary>

- **Data Minimization:** Collects only profile name, email, salted/hashed password credentials, and user-entered EBI/wealth records—no bank-login scraping and zero sales of financial data to advertisers or brokers.
- **Authentication & Session Boundaries:** Stateless Bearer token (`JWT`) authentication guards every `/api/v1` financial route, with automatic client-side session revocation on `401 Unauthorized` and safe redirect validation (`safeNextUrl`) to block open-redirect attacks.
- **Device-Level Credential Protection:** Mobile tokens are encrypted at rest in hardware-backed keystores via `expo-secure-store` (iOS Keychain / Android Keystore).
- **Full User Ownership & Explicit Consent:** Interactive, clause-by-clause Privacy Policy and Terms verification ensures informed onboarding, and users retain full CRUD control to edit or permanently delete any expense, budget, or wealth entry at any time.

</details>

<br />

---

<a id="monolithic-architecture-infrastructure"></a>

## **Monolithic Architecture Infrastructure**

All four Finamo layers operate inside one cohesive **Monolithic Architecture Infrastructure**—combining server-rendered web views, typed `/api/v1` JSON endpoints for the universal mobile/web companion, strict security guardrails, and portable relational SQL storage in a single auditable codebase.

<div align="center">
  <img src="./assets/finamo-monolith-arch.svg" alt="Finamo Monolithic Architecture Infrastructure — Frontend, Backend, Security, and Database Layers" width="100%" />
</div>

<br />

| Layer | Infrastructure Row | Core Technologies & Controls |
| :---: | :--- | :--- |
| **Row 1** | **Frontend Stack** | **Web SSR:** `Jinja2`, `HTML5`, `CSS3`, Vanilla JavaScript · **Companion (`finamo-app`):** `React Native 0.88`, `Expo 58`, `React 19`, `TypeScript`, `react-native-web`, `react-native-svg` (custom EBI gauges, balance beams, dark glassmorphic UI) |
| **Row 2** | **Backend Stack** | `Python`, **FastAPI** (`/api/v1` REST endpoints for `auth`, `summary`, `expenses`, `budgets`, `wealth`), `Pydantic` validation, typed API contracts (`DashboardSummary`, `ExpenseStats`, `BudgetsResponse`, `WealthOverview`), `pytest`, `tsc --noEmit`, Linux (`Pop!_OS`), Git/GitHub |
| **Row 3** | **Security Layer** | Stateless Bearer `JWT` auth on all `/api/v1` financial routes · Auto session revocation on `401 Unauthorized` · `safeNextUrl` open-redirect protection · `expo-secure-store` (iOS Keychain / Android Keystore) · Salted/hashed passwords · Data minimization · Interactive clause-by-clause consent · Full user CRUD deletion |
| **Row 4** | **Database Layer** | Relational SQL storage · **`SQLite`** for zero-config local/dev portability · **`PostgreSQL`-ready** for production multi-user workloads · Composite monthly budgets (`alert_threshold_pct`), liability `due_day` tracking, multi-currency records (`₹`, `$`, `€`, `£`, `¥`) |

<br />

---

<a id="agentic-coding-workflow"></a>

## **Agentic Coding Platform, Prompt History & `IMPLEMENTATION.md`**

<div align="center">
  <img src="./assets/finamo-agentic-dev.svg" alt="Agentic Coding Workflow — Visual Studio Code, Prompt History Used, and IMPLEMENTATION.md" width="100%" />
</div>

<br />

- **Agentic Coding Platform:** **Visual Studio Code** (on Pop!_OS Linux) used as the primary iterative development hub for planning, agentic code generation, diff reviews, and running terminal checks (`pytest`, `tsc --noEmit`, Git checkpoints).
- **Prompt History Used:** [`./PROMPT_HISTORY.md`](./PROMPT_HISTORY.md) — structured record of the iterative prompts driving Finamo's architecture, UI aesthetics, security hardening, and companion client.
- **Architecture Blueprint:** [`./IMPLEMENTATION.md`](./IMPLEMENTATION.md) — living technical spec capturing module boundaries, API contracts, verification gates, and deployment notes.

<details>
<summary><b>View Prompt History Phases (Summary)</b></summary>

| Phase | Prompt Focus | Output / Artifact |
| :---: | :--- | :--- |
| `01` | Dark obsidian grid canvas, frosted glassmorphic tokens & floating currency orbs | Landing page CSS & `finamo-app` SVG theme |
| `02` | EBI allocation logic (`Expense · Budget · Invest`), `Focus Mix` & `Health Arc` | Domain services, gauges & balance-beam visuals |
| `03` | Unified FastAPI `/api/v1` REST API + Jinja2 SSR + SQL schema | Typed `DashboardSummary`, `ExpenseStats`, `BudgetsResponse`, `WealthOverview` |
| `04` | Security & privacy guardrails | Bearer JWT, `401` auto-revocation, `safeNextUrl`, `expo-secure-store`, consent flow |
| `05` | Cross-platform companion & QA hardening | `Expo 58` / `React Native 0.88` / `React 19` + `pytest` & `tsc --noEmit` |

</details>

<br />

---

<a id="future-updates--roadmap"></a>

## **Future Updates & Roadmap**

<div align="center">
  <img src="./assets/finamo-roadmap.svg" alt="Finamo Future Updates and Roadmap" width="100%" />
</div>

<br />

| Horizon | Milestone | Scope |
| :---: | :--- | :--- |
| **Next Up** | **Live Multi-Currency FX Sync** | Real-time rates & historical snapshots across `₹`, `$`, `€`, `£`, and `¥` in base currency |
| **Next Up** | **Smart Bill & Liability Alerts** | Recurring bill schedulers, automated `due_day` alerts, and downloadable CSV / PDF reports |
| **Planned** | **Production Cloud Pipeline** | Docker Compose + PostgreSQL hosting, CI/CD (`pytest` + `tsc`) gates, backups & latency metrics |
| **Planned** | **Biometric Lock & Encrypted Backup** | Device biometrics on mobile, encrypted local exports, and zero-credential CSV statement import |
| **Exploring** | **Opt-In AI Financial Copilot** | Privacy-safe spending forecasts, anomaly detection & natural-language EBI Q&A |
| **Exploring** | **Offline-First & Widgets** | Local write queue with sync, home-screen EBI gauges & interactive historical balance-beam replay |

<br />

---

<a id="quick-start"></a>

## **Quick Start**

```bash
# 1. Clone the repository
git clone [https://github.com/AiDisUpTorr/Finamo.git](https://github.com/AiDisUpTorr/Finamo.git)
cd Finamo

# 2. Run the FastAPI backend & SSR web app
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app:app --reload

# 3. Run backend tests
pytest

# 4. Run the cross-platform companion (finamo-app) in a second terminal
cd finamo-app
npm install
npm run typecheck    # tsc --noEmit
npm run web          # Expo Web (or: npm start for Expo Go QR)
```

---

<div align="center">
  <img src="./assets/finamo-footer.svg" alt="Finamo — Let Money Work For You Footer" width="100%" />
</div>
