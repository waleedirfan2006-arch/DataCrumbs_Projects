/**
 * Safe Append-Only Lead Generator for LeadFlow
 * ----------------------------------------------------------------------------
 * Appends 100 unique, realistic fictional leads to the existing Google Sheet
 * WITHOUT modifying or deleting any existing records.
 *
 * Usage:
 *   Preview (no writes):   node scripts/seed-leads.mjs --dry-run
 *   Append to sheet:       node scripts/seed-leads.mjs
 *
 * Note: Your service account needs "Editor" access on the spreadsheet to append rows.
 * (Read-only dashboard viewing only requires "Viewer" access.)
 */

import fs from "node:fs";
import path from "node:path";
import { google } from "googleapis";

const COUNT_TO_GENERATE = 100;
const IS_DRY_RUN = process.argv.includes("--dry-run");

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) {
    throw new Error(".env.local not found in project root.");
  }
  const content = fs.readFileSync(envPath, "utf8");
  const env = {};
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const val = trimmed.slice(eqIndex + 1).trim().replace(/^["']|["']$/g, "");
    env[key] = val;
  }
  return env;
}

function extractSpreadsheetId(raw) {
  const trimmed = raw.trim();
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match?.[1]) return match[1];
  return trimmed.split(/[/?#]/)[0] ?? trimmed;
}

const CLIENT_PREFIXES = [
  "Apex", "Nova", "Vertex", "Horizon", "Nimbus", "Cobalt", "Meridian", "Stratos",
  "Lumina", "Quantum", "Zenith", "Pulse", "Atlas", "Vanguard", "Summit", "Cascade",
  "Ember", "Solstice", "Crest", "Harbor", "Kestrel", "Orion", "Pioneer", "Redwood",
  "Silverline", "Terra", "Velox", "Beacon", "CloudPeak", "Drift",
];

const CLIENT_SUFFIXES = [
  "Labs", "Digital", "Systems", "Group", "Studio", "Solutions", "Health", "Commerce",
  "Logistics", "Media", "Ventures", "Analytics", "Works", "Tech", "Partners", "Retail",
  "Interactive", "Collective", "Capital", "Dynamics",
];

const SERVICES = [
  "Web Development",
  "UI/UX Design",
  "SaaS MVP",
  "E-commerce Store",
  "Mobile App",
  "Brand Identity",
  "SEO & Growth",
  "Booking Platform",
  "CRM Automation",
  "Analytics Dashboard",
  "AI Integration",
  "Conversion Redesign",
];

const SOURCES = ["Website", "LinkedIn", "Referral"];
const STATUSES = ["New", "In Contact", "Closed Won", "Lost"];

// Deterministic pseudo-random generator for reproducible dry-run previews
function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function generateLeadRows(existingIds, startNumber, count) {
  const rand = createRng(20261223);
  const usedIds = new Set(existingIds);
  const usedNames = new Set();
  const rows = [];

  // Spread dates evenly across 2026-07-01 to 2026-12-22
  const startDateMs = Date.parse("2026-07-01T00:00:00Z");
  const endDateMs = Date.parse("2026-12-22T00:00:00Z");
  const rangeMs = endDateMs - startDateMs;

  let nextNum = startNumber;

  while (rows.length < count) {
    const leadId = `L${String(nextNum).padStart(3, "0")}`;
    nextNum += 1;
    if (usedIds.has(leadId)) continue;
    usedIds.add(leadId);

    // Unique realistic client name
    let clientName = "";
    for (let attempt = 0; attempt < 20; attempt++) {
      const p = CLIENT_PREFIXES[Math.floor(rand() * CLIENT_PREFIXES.length)];
      const s = CLIENT_SUFFIXES[Math.floor(rand() * CLIENT_SUFFIXES.length)];
      const candidate = `${p} ${s}`;
      if (!usedNames.has(candidate)) {
        clientName = candidate;
        usedNames.add(candidate);
        break;
      }
    }
    if (!clientName) {
      clientName = `Client Enterprise ${nextNum}`;
    }

    const service = SERVICES[Math.floor(rand() * SERVICES.length)];
    // Budgets rounded to nearest $250 between $1,500 and $18,000
    const rawBudget = 1500 + Math.floor(rand() * 67) * 250;
    const source = SOURCES[rows.length % SOURCES.length];
    const status = STATUSES[(rows.length + Math.floor(rand() * 4)) % STATUSES.length];

    const dateMs = startDateMs + Math.floor(rand() * rangeMs);
    const createdDate = new Date(dateMs).toISOString().slice(0, 10);

    rows.push([
      leadId,
      clientName,
      service,
      rawBudget,
      source,
      status,
      createdDate,
    ]);
  }

  // Sort generated batch chronologically for neatness
  rows.sort((a, b) => a[6].localeCompare(b[6]));
  return rows;
}

async function main() {
  const env = loadEnvLocal();
  const spreadsheetId = extractSpreadsheetId(env.GOOGLE_SPREADSHEET_ID || "");
  const sheetName = env.GOOGLE_SHEET_NAME || "Leads";
  const keyPath = env.GOOGLE_APPLICATION_CREDENTIALS
    ? path.resolve(process.cwd(), env.GOOGLE_APPLICATION_CREDENTIALS)
    : "";

  if (!spreadsheetId) {
    throw new Error("GOOGLE_SPREADSHEET_ID is missing in .env.local.");
  }
  if (!keyPath || !fs.existsSync(keyPath)) {
    throw new Error("Service account JSON file not found via GOOGLE_APPLICATION_CREDENTIALS.");
  }

  const auth = new google.auth.GoogleAuth({
    keyFile: keyPath,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
  const sheets = google.sheets({ version: "v4", auth });

  // Read existing Lead_IDs to prevent any duplicates
  const existingRes = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `${sheetName}!A:A`,
  });
  const existingValues = existingRes.data.values ?? [];
  const existingIds = new Set();
  let maxNum = 0;

  for (let i = 1; i < existingValues.length; i++) {
    const rawId = String(existingValues[i]?.[0] ?? "").trim();
    if (!rawId) continue;
    existingIds.add(rawId);
    const numMatch = rawId.match(/(\d+)$/);
    if (numMatch) {
      const n = Number.parseInt(numMatch[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }

  const newRows = generateLeadRows(existingIds, maxNum + 1, COUNT_TO_GENERATE);

  console.log(`Existing lead rows detected: ${existingIds.size} (highest ID suffix: ${maxNum})`);
  console.log(`Generated ${newRows.length} unique rows (first 3 preview):`);
  console.table(newRows.slice(0, 3));

  if (IS_DRY_RUN) {
    console.log("Dry run complete. No changes were written to Google Sheets.");
    return;
  }

  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: `${sheetName}!A:G`,
    valueInputOption: "USER_ENTERED",
    insertDataOption: "INSERT_ROWS",
    requestBody: {
      values: newRows,
    },
  });

  console.log(
    `Successfully appended ${newRows.length} new leads to "${sheetName}" without modifying existing records.`
  );
}

main().catch((err) => {
  console.error("Seed script failed:", err.message || err);
  process.exit(1);
});
