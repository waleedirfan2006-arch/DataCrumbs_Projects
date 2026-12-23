# LeadFlow — Agency & Freelance Lead Tracker Dashboard

LeadFlow is a modern, full-stack Agency & Freelance CRM Lead Tracker Dashboard built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Recharts**, and the **Google Sheets API**. It connects directly to your Google Spreadsheet (`My Dashboard Database`, `Leads` worksheet) via a secure server-side API route to display real-time KPIs, pipeline analytics, and recent lead activity.

---

## 1. Project Overview

Agencies and freelancers often manage incoming client inquiries in Google Sheets. **LeadFlow** transforms that spreadsheet into a live, executive-ready CRM dashboard without migrating away from your existing workflow. Every 30 seconds (or on manual refresh), the frontend fetches fresh, structured data from a server-side Next.js API route (`/api/leads`) authenticated with a Google Cloud service account.

---

## 2. Features

- **Live Google Sheets Sync**: Reads directly from the `Leads` worksheet tab via `googleapis`.
- **Four Real-Time KPI Cards**:
  - **Total Leads**: Count of all valid leads.
  - **Pipeline Value**: Sum of `Project_Budget_USD` for `New` and `In Contact` leads.
  - **Closed Won Value**: Sum of `Project_Budget_USD` for `Closed Won` leads.
  - **Win Rate**: `(Closed Won Deals / (Closed Won Deals + Lost Deals)) × 100`.
- **Interactive Data Visualizations (Recharts)**:
  - **Leads by Source** bar chart.
  - **Leads by Status** donut/pie chart.
- **Recent Leads Table**: Displays the 5 most recent leads with color-coded status badges (`New`, `In Contact`, `Closed Won`, `Lost`).
- **Auto & Manual Refresh**: Polls `/api/leads` every 30 seconds and includes a manual Refresh button with a last-updated timestamp.
- **Resilient States**: Dedicated loading skeleton, empty-sheet state, and actionable error banners.
- **Responsive Design**: Optimized for desktop, tablet, and mobile viewports.

---

## 3. Technology Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Charts**: Recharts
- **Icons**: Lucide React
- **Backend Integration**: Google Sheets API v4 (`googleapis`)

---

## 4. Dashboard Screenshots

> Replace the placeholders below with actual screenshots after connecting your live Google Sheet.

### Desktop Overview
![LeadFlow Desktop Dashboard](./public/screenshots/desktop-overview.png)
*Placeholder: KPI cards, Leads by Source bar chart, Leads by Status pie chart, and Recent Leads table.*

### Mobile View
![LeadFlow Mobile Dashboard](./public/screenshots/mobile-overview.png)
*Placeholder: Responsive stacked KPI cards and horizontally scrollable leads table.*

---

## 5. Project Folder Structure

```text
.
├── public/
│   └── leadflow-logo.svg          # LeadFlow brand icon
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   └── leads/
│   │   │       └── route.ts       # Server-side Google Sheets API endpoint
│   │   ├── globals.css            # Tailwind CSS & light theme variables
│   │   ├── layout.tsx             # Root layout & metadata
│   │   └── page.tsx               # Main dashboard page
│   ├── components/
│   │   ├── DashboardClient.tsx    # Polling, state management, and layout shell
│   │   ├── KpiCards.tsx           # Four CRM KPI summary cards
│   │   ├── LeadCharts.tsx         # Recharts bar & pie visualizations
│   │   ├── RecentLeadsTable.tsx   # Recent 5 leads table
│   │   └── StatusBadge.tsx        # Color-coded lead status badge
│   ├── lib/
│   │   ├── google-sheets.ts       # Server-only Google Sheets API client
│   │   └── kpi-calculations.ts    # Row parsing, KPIs, and chart aggregations
│   └── types/
│       └── lead.ts                # TypeScript interfaces
├── .env.example                   # Placeholder environment variables
├── .gitignore                     # Excludes .env.local, secrets, node_modules, .next
├── package.json                   # Dependencies and npm scripts
└── README.md                      # Project documentation
```

---

## 6. Installation Instructions

1. **Clone the repository** (or navigate to your project folder):
   ```bash
   git clone https://github.com/<your-username>/leadflow.git
   cd leadflow
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

---

## 7. Google Cloud Setup Instructions

1. Go to the [Google Cloud Console](https://console.cloud.google.com/).
2. Create a new project (e.g., `leadflow-crm`) or select an existing one.
3. Navigate to **APIs & Services → Library**, search for **Google Sheets API**, and click **Enable**.
4. Navigate to **IAM & Admin → Service Accounts** and click **Create Service Account**:
   - Name: `leadflow-sheets-reader`
   - Click **Create and Continue**, then **Done** (no project-wide IAM role is required).
5. Click the newly created service account → **Keys** tab → **Add Key → Create new key → JSON**.
6. Download the JSON key file and keep it secure outside of version control. You will use its `client_email` and `private_key` values in `.env.local`.

---

## 8. Google Sheets Sharing Instructions

1. Open your Google Spreadsheet (**My Dashboard Database**) containing the **Leads** worksheet tab.
2. Ensure row 1 of the `Leads` tab contains these column headers:
   - `Lead_ID`
   - `Client_Name`
   - `Service_Requested`
   - `Project_Budget_USD`
   - `Lead_Source`
   - `Status`
   - `Created_Date`
3. Copy the **Spreadsheet ID** from the browser URL:
   `https://docs.google.com/spreadsheets/d/<YOUR_SPREADSHEET_ID>/edit`
4. Click the **Share** button in the top-right corner of Google Sheets.
5. Paste your service account email (e.g., `leadflow-sheets-reader@your-project.iam.gserviceaccount.com`), set permission to **Viewer**, uncheck "Notify people", and click **Share**.

---

## 9. Environment Variable Configuration

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Edit `.env.local` with your real values:

```env
GOOGLE_SPREADSHEET_ID=your_google_spreadsheet_id_here
GOOGLE_SHEET_NAME=Leads

# Option A: Inline credentials (recommended for both local & cloud deployment)
GOOGLE_SERVICE_ACCOUNT_EMAIL=your-service-account@your-project.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYOUR_PRIVATE_KEY_HERE\n-----END PRIVATE KEY-----\n"

# Option B (Alternative for local development): Path to service account JSON
# GOOGLE_APPLICATION_CREDENTIALS=./service-account.json
```

---

## 10. How to Run Locally

Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

To run type-checking, linting, and a production build check:

```bash
npx tsc --noEmit
npm run lint
npm run build
```

---

## 11. How to Deploy (Vercel)

1. Push your repository to GitHub (see Git commands below).
2. Import the repository in [Vercel](https://vercel.com/new).
3. In **Project Settings → Environment Variables**, add:
   - `GOOGLE_SPREADSHEET_ID`
   - `GOOGLE_SHEET_NAME` (`Leads`)
   - `GOOGLE_SERVICE_ACCOUNT_EMAIL`
   - `GOOGLE_PRIVATE_KEY` (paste the full private key including `-----BEGIN PRIVATE KEY-----` and `-----END PRIVATE KEY-----`)
4. Click **Deploy**.

---

## 12. Security Notes

- **Server-Only Credentials**: All Google Sheets authentication happens inside `src/lib/google-sheets.ts` and `src/app/api/leads/route.ts`. Credentials are never bundled into client components.
- **Git Protection**: `.gitignore` excludes `.env*` (except `.env.example`), `*.json` credential files, `node_modules/`, and `.next/`.
- **Least Privilege**: Grant the service account **Viewer** access only to the specific spreadsheet—never Editor or project-wide IAM roles.

---

## Pushing to a New GitHub Repository

Review `git status` first to confirm no `.env.local` or credential JSON files are staged, then run:

```bash
git init
git add .
git status
git commit -m "feat: build LeadFlow agency & freelance lead tracker dashboard with Google Sheets integration"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo-name>.git
git push -u origin main
```
