import { NextResponse } from "next/server";
import {
  fetchLeadsFromGoogleSheets,
  GoogleSheetsError,
} from "@/lib/google-sheets";

export async function GET() {
  try {
    const data = await fetchLeadsFromGoogleSheets();
    return NextResponse.json(data, {
      status: 200,
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (error: unknown) {
    if (error instanceof GoogleSheetsError) {
      return NextResponse.json(
        {
          error: error.message,
          code: error.code,
        },
        {
          status: error.statusCode,
          headers: {
            "Cache-Control": "no-store, max-age=0",
          },
        }
      );
    }

    const message =
      error instanceof Error ? error.message : "An unexpected error occurred.";

    return NextResponse.json(
      {
        error: message,
        code: "INTERNAL_ERROR",
      },
      {
        status: 500,
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  }
}
