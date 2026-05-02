import { NextResponse } from "next/server";
import { Log } from "campus-logging-middleware";

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const level = typeof body.level === "string" ? body.level : "info";
  const packageName = typeof body.packageName === "string" ? body.packageName : "page";
  const message = typeof body.message === "string" ? body.message : "frontend telemetry event";
  const result = await Log("frontend", level, packageName, message);

  return NextResponse.json({
    ok: result.ok,
    result
  });
}
