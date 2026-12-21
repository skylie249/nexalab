import { buildLlmsTxt } from "@/lib/aiFeeds";

// AI 에이전트·답변 엔진용 사이트 안내(llmstxt.org 형식). content/ 글 목록으로 빌드 때 정적 생성한다.
export const dynamic = "force-static";

export function GET() {
  return new Response(buildLlmsTxt(), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
