import fs from "node:fs";
import path from "node:path";
import { google } from "googleapis";
import { buildDashboardData, parseSheetRows } from "@/lib/kpi-calculations";
import type { LeadsDashboardData } from "@/types/lead";

export class GoogleSheetsError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(message: string, statusCode = 500, code = "SHEETS_ERROR") {
    super(message);
    this.name = "GoogleSheetsError";
    this.statusCode = statusCode;
    this.code = code;
  }
}


function getGoogleAuth() {
  const scopes = ["https://www.googleapis.com/auth/spreadsheets.readonly"];

  // Vercel authentication using environment variables
  const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim();
  const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (clientEmail && privateKey) {
    return new google.auth.GoogleAuth({
      credentials: {
        client_email: clientEmail,
        private_key: privateKey,
      },
      scopes,
    });
  }

  // Local development using service-account.json
  const credentialsEnv = process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim();

  if (!credentialsEnv) {
    throw new GoogleSheetsError(
      "Google credentials are not configured.",
      500,
      "MISSING_CREDENTIALS"
    );
  }

  const resolvedKeyPath = path.isAbsolute(credentialsEnv)
    ? credentialsEnv
    : path.resolve(process.cwd(), credentialsEnv);

  if (!fs.existsSync(resolvedKeyPath)) {
    throw new GoogleSheetsError(
      "Service account JSON file was not found.",
      500,
      "CREDENTIALS_FILE_NOT_FOUND"
    );
  }

  return new google.auth.GoogleAuth({
    keyFile: resolvedKeyPath,
    scopes,
  });
}

function extractSpreadsheetId(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match?.[1]) {
    return match[1];
  }
  return trimmed.split(/[/?#]/)[0] ?? trimmed;
}

/**
 * Fetches live lead rows from the configured Google Spreadsheet and worksheet tab,
 * parses them into structured Lead objects, and computes all dashboard KPIs & charts.
 * Runs exclusively on the server.
 */
export async function fetchLeadsFromGoogleSheets(): Promise<LeadsDashboardData> {
  const rawSpreadsheetId = process.env.GOOGLE_SPREADSHEET_ID?.trim();
  if (
    !rawSpreadsheetId ||
    rawSpreadsheetId === "your_google_spreadsheet_id_here"
  ) {
    throw new GoogleSheetsError(
      "GOOGLE_SPREADSHEET_ID is not configured. Add your Google Sheet ID to .env.local.",
      500,
      "MISSING_SPREADSHEET_ID"
    );
  }

  const spreadsheetId = extractSpreadsheetId(rawSpreadsheetId);

  const sheetName = process.env.GOOGLE_SHEET_NAME?.trim() || "Leads";
  const auth = getGoogleAuth();
  const sheets = google.sheets({ version: "v4", auth });

  try {
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `${sheetName}!A:Z`,
      valueRenderOption: "UNFORMATTED_VALUE",
      dateTimeRenderOption: "FORMATTED_STRING",
    });

    const rows = response.data.values ?? [];
    const leads = parseSheetRows(rows);
    return buildDashboardData(leads, sheetName);
  } catch (err: unknown) {
    if (err instanceof GoogleSheetsError) {
      throw err;
    }

    const apiErr = err as {
      code?: number;
      status?: number;
      message?: string;
    };
    const status = apiErr?.code || apiErr?.status || 502;
    const message = apiErr?.message || "Failed to fetch data from Google Sheets.";

    if (status === 403) {
      throw new GoogleSheetsError(
        "Permission denied accessing Google Sheet. Ensure the spreadsheet is shared with your service account's client_email (Viewer access) and Google Sheets API is enabled.",
        403,
        "PERMISSION_DENIED"
      );
    }

    if (status === 404) {
      throw new GoogleSheetsError(
        `Spreadsheet or worksheet tab "${sheetName}" was not found. Verify GOOGLE_SPREADSHEET_ID and GOOGLE_SHEET_NAME.`,
        404,
        "NOT_FOUND"
      );
    }

    if (status === 400 && message.toLowerCase().includes("unable to parse range")) {
      throw new GoogleSheetsError(
        `Worksheet tab "${sheetName}" does not exist in the spreadsheet.`,
        404,
        "SHEET_TAB_NOT_FOUND"
      );
    }

    throw new GoogleSheetsError(
      `Google Sheets API error: ${message}`,
      status >= 400 && status < 600 ? status : 502,
      "GOOGLE_API_ERROR"
    );
  }
}
