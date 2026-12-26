# CloudWise — Cloud Service-Model, Deployment-Model & Cost Advisor

> An interactive, zero-backend Cloud Computing decision-support & FinOps dashboard built for **ABES Engineering College, Ghaziabad**.

---

## Student & Submission Details

| Field | Details |
| :--- | :--- |
| **Student Name** | Shreyas Yadav |
| **Roll Number** | `2503201001126` |
| **Personal Variant Seed (Last 2 Digits)** | `26` |
| **College** | ABES Engineering College, Ghaziabad |
| **Default Variant Workload (`#26`)** | `8 vCPUs` • `32 GB RAM` • `750 GB SSD` • `1900 GB BW` • `110 Active Users` • `730 hrs/mo` |

---

## Problem Statement

Selecting the right cloud **service model** (`IaaS`, `PaaS`, or `SaaS`) and **deployment model** (`Public`, `Private`, `Hybrid`, or `Community`) is often treated as guesswork—leading to over-provisioned compute bills, compliance gaps, or slow time-to-market. Students, startups, and engineering teams need a transparent, interactive workbench that bridges **cloud architecture theory** with **quantitative cost estimation** and **elastic auto-scaling economics**.

---

## Cloud Concepts Covered

- **NIST SP 800-145 Essential Characteristics:** On-Demand Self-Service, Broad Network Access, Resource Pooling, Rapid Elasticity, and Measured Service (scored dynamically on a live Radar Chart).
- **Cloud Service Models:** `IaaS`, `PaaS`, and `SaaS` trade-offs across control, DevOps effort, pricing, lock-in risk, and the **9-layer Shared Responsibility Model**.
- **Cloud Deployment Models:** `Public Cloud`, `Private Cloud`, `Hybrid Cloud`, and `Community Cloud` decision logic based on data sensitivity, compliance, traffic elasticity, and budget.
- **Cloud Economics (CapEx vs. OpEx):** Side-by-side monthly/annual TCO breakdown across Compute, Storage, Network Egress, and Management/License Overhead, plus a **36-month cumulative TCO curve** comparing On-Premises hardware CapEx against pay-as-you-go Cloud OpEx.
- **24-Hour Auto-Scaling & Waste Elimination:** Policy-driven horizontal scaling (`min`/`max` instances, scale-out/scale-in CPU thresholds, cooldown period) quantifying cost savings versus static peak-provisioned capacity.

---

## Key Features Implemented

### 1. Service & Deployment Model Advisor
- Switchable **Live Control Panel** and **3-Step Guided Wizard** modes.
- Captures Team Technical Expertise, Control & Customization Needed, Data Sensitivity & Compliance, Traffic Pattern, Time-to-Market Priority, and Monthly Budget Limit (`INR ₹` / `USD $`).
- Outputs recommended **Service Model** and **Deployment Model** with confidence scores, score distribution bars, budget alignment check, tailored architectural reasoning, and a **NIST Scorecard**.
- One-click **"Price in Comparator"** handoff sends suggested workload specs directly to the Cost Comparator.

### 2. ABES Cloud Monthly Cost Comparator
- Pre-loaded with **Personal Roll Variant `#26`** defaults (`8 vCPUs, 32 GB RAM, 750 GB SSD, 1900 GB BW, 110 users, 730 hrs/mo`).
- Editable **ABES Cloud Rate Card & Variant Drawer** allowing live customization of all pricing rates, FX conversion rate (`1 USD = ₹84.00`), and Roll Number Variant parameters (persisted in `localStorage`).
- **Monthly / Annual** billing toggle and **On-Premises CapEx vs. Cloud OpEx** comparison toggle (including a **36-month cumulative TCO area chart**).
- **Recharts Stacked Bar Chart** breaking down Compute, Storage, Network Egress, and Management / License Overhead.
- **Save Scenario** (`localStorage` table with Load/Delete) and **Export Report (JSON / CSV / Print PDF)**.

### 3. 24-Hour Auto-Scaling Simulator
- Four realistic traffic presets: *E-Commerce Flash Sale*, *9-to-5 Enterprise App*, *Global 24/7 SaaS*, and *Nightly Batch Processing*, plus a **Custom Traffic Spike Injector** (intensity & peak hour).
- Configurable policy controls: Min Instances, Max Instances, Scale-Out CPU Threshold, Scale-In CPU Threshold, and Cooldown Period.
- **Play / Pause / Step / Reset** playback controls with `1x`, `2x`, `4x` speed and an interactive 00:00–23:00 timeline scrubber.
- Dual-axis **Recharts ComposedChart** (`CPU %` or `RPS` vs. `Active Instances`), hourly spend comparison bar chart, real-time color-coded **Scaling Event Log**, and **Cloud Economics Savings Summary** (Auto-Scaled Cost, Static Peak Cost, Money Saved, % Waste Eliminated).

### 4. Learn & Rate Card Reference Tab
- Complete **ABES Cloud Rate Card** table synced live with the editable drawer and `INR`/`USD` toggle.
- Visual **Shared Responsibility Model** across 9 stack layers (`On-Premises`, `IaaS`, `PaaS`, `SaaS`).
- Comprehensive **IaaS vs. PaaS vs. SaaS** comparison matrix and **Deployment Models** quick guide.

---

## Tech Stack & Zero-Cost Compliance

| Layer | Technology |
| :--- | :--- |
| **UI Framework** | React 19 + TypeScript |
| **Build Tool** | Vite 6 |
| **Styling** | Tailwind CSS v4 (Dark & Light Mode) |
| **Data Visualization** | Recharts |
| **Icons** | Lucide-React |
| **Persistence** | Browser `localStorage` |

> **Zero-Cost Compliance Statement:** CloudWise is 100% client-side with **zero backend servers, zero paid APIs, zero databases, and zero credit card requirements**. It builds to static files and deploys completely free on **Vercel** or **Netlify** free tiers.

---

## Local Setup & Commands

```bash
# 1. Navigate to the project directory
cd C:\Users\somom\.gemini\antigravity\scratch\cloudwise

# 2. Install dependencies
npm install

# 3. Start the local development server
npm run dev

# 4. Type-check and create a production build
npm run build

# 5. Preview the production build locally
npm run preview
```

---

## Live Deployed URL

> **Status:** _Pending deployment_
>
> - **Live URL:** `https://<your-cloudwise-deployment>.vercel.app` *(replace after deploying to Vercel or Netlify)*
> - **Vercel Setup:** Import repository → Framework: `Vite` → Build Command: `npm run build` → Output Directory: `dist`.
> - **Netlify Setup:** Import repository → Build Command: `npm run build` → Publish Directory: `dist`.

---

## Screenshots

> _Add captured screenshots of each module before final submission:_

| Module | Screenshot Placeholder |
| :--- | :--- |
| **1. Model Advisor & NIST Scorecard** | `![Model Advisor](./screenshots/01-advisor.png)` |
| **2. ABES Cloud Cost Comparator & TCO** | `![Cost Comparator](./screenshots/02-comparator.png)` |
| **3. 24-Hour Auto-Scaling Simulator** | `![Auto-Scaling Simulator](./screenshots/03-simulator.png)` |
| **4. Learn & Rate Card Reference** | `![Learn & Rate Card](./screenshots/04-reference.png)` |

---

<p align="center">
  <strong>Built by Shreyas Yadav | Roll No: 2503201001126 | Variant: 26</strong><br/>
  ABES Engineering College, Ghaziabad
</p>
