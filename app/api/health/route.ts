import { NextResponse } from "next/server";
import { resolveApiRuntimeHealth } from "../../../lib/infrastructure/api-runtime-health-runtime";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const verify = new URL(request.url).searchParams.get("verify") === "1";
  const { body, status } = await resolveApiRuntimeHealth(verify);
  return NextResponse.json(body, { status });
}
