import { buildLlmsFullTxt } from "@/lib/aiFeeds";

// 공개 가이드·개발 기록 본문 전체를 마크다운 한 파일로 제공한다(llms.txt의 확장 관례). 빌드 때 정적 생성.
export const dynamic = "force-static";

export function GET() {
  return new Response(buildLlmsFullTxt(), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
