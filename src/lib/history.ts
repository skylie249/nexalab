import { loadLogFiles } from "@/lib/content";

// 개발 기록(빌드로그)은 content/logs/<slug>.md 파일에서 읽는다(src/lib/content.ts).

export interface HistoryEntrySummary {
  slug: string;
  title: string;
  summary: string;
  work_date: string;
}

function toSummary({ slug, title, summary, work_date }: HistoryEntrySummary): HistoryEntrySummary {
  return { slug, title, summary, work_date };
}

export function getAllHistoryEntries() {
  return loadLogFiles();
}

export function getHistoryEntry(slug: string) {
  return loadLogFiles().find((entry) => entry.slug === slug) ?? null;
}

// 홈 상단 "개발 기록" 하이라이트용 최신 N개
export function getRecentHistoryEntries(limit = 3): HistoryEntrySummary[] {
  return loadLogFiles().slice(0, limit).map(toSummary);
}

export function getHistoryEntrySummary(slug: string): HistoryEntrySummary | null {
  const entry = getHistoryEntry(slug);
  return entry ? toSummary(entry) : null;
}

// 도구 페이지 하단 "이 도구는 어떻게 만들었나요?"에 연결할 출시 빌드로그.
// 도구가 여러 번 개선됐으면 그 도구가 처음 공개된(또는 핵심 기능이 추가된) 기록을 고른다.
// 연결된 파일이 없으면 섹션이 숨겨진다(llms-txt-generator 기록은 2026-11-27 삭제됨).
export const TOOL_BUILD_LOGS = {
  "llms-txt-generator": "llms-txt-generator-and-dashboard-launch",
  // SEO/GEO 체커 자체의 최초 출시 기록은 없고, 접근성 점검이 이 도구에 추가된 기록이 가장 가깝다
  "seo-geo-checker": "accessibility-checker-and-self-audit",
  "adsense-precheck": "adsense-reapplication-content-and-precheck-tool",
  "security-check": "security-checker-and-tool-hub-restructure",
  "all-in-one": "security-checker-and-tool-hub-restructure",
} as const;

export type ToolWithBuildLog = keyof typeof TOOL_BUILD_LOGS;

export function getToolBuildLog(tool: ToolWithBuildLog) {
  return getHistoryEntrySummary(TOOL_BUILD_LOGS[tool]);
}
