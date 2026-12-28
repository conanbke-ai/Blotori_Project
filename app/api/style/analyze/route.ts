import { NextResponse } from "next/server";
import { resolveStyleAnalysis } from "../../../../lib/infrastructure/style-analysis-runtime";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const result = await resolveStyleAnalysis(await request.json());
    if (result.kind === "invalid-input") {
      return NextResponse.json({ error: result.message }, { status: 400 });
    }
    if (result.kind === "provider-unavailable") {
      return NextResponse.json({ error: "OPENAI_API_KEY가 설정되지 않았습니다." }, { status: 503 });
    }
    return NextResponse.json({ suggestedName: result.suggestedName, signature: result.signature });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "문체 분석 중 오류가 발생했습니다." }, { status: 500 });
  }
}
