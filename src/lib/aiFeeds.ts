import "server-only";
import { GUIDE_CATEGORIES, getGuideCategoryLabel } from "@/lib/guides";
import { loadGuideFiles, loadLogFiles } from "@/lib/content";
import { getPostLastModified } from "@/lib/postIndexing";
import { SITE_NAME, absoluteUrl } from "@/lib/seo";

// llms.txt · llms-full.txt · feed.xml이 같은 글 목록과 도구 목록을 쓰도록 한 곳에 모은다.
// 모두 빌드 때 정적 파일로 만들어지므로 content/에 글을 추가하고 배포하면 함께 갱신된다.

export const SITE_SUMMARY =
  "웹사이트 운영·진단 실무 가이드. SEO·GEO, 웹 보안, 성능·접근성을 직접 겪은 사례와 수치 중심으로 다루고, URL만 넣으면 바로 쓰는 무료 진단 도구를 함께 제공한다. 한국어 전용.";

export const AUTHOR_NAME = "Kim Ho-gyun";

// 색인 유지 대상 진단 도구(CLAUDE.md). 삭제한 도구는 넣지 않는다.
export const TOOLS = [
  {
    path: "/ko/tools/site-check/all-in-one",
    name: "통합 사이트 점검",
    description: "URL 하나로 SEO·GEO, 보안 헤더, 애드센스 사전 점검, llms.txt 존재 여부를 한 번에 돌리고 가장 급한 문제 3개를 골라 준다.",
  },
  {
    path: "/ko/tools/seo-geo-checker",
    name: "SEO·GEO·접근성 점검기",
    description: "기본 SEO 항목, AI 검색엔진(GEO) 대응 상태, WCAG 기반 정적 접근성 항목을 통과/주의/실패로 보여 주고 고치는 법을 안내한다.",
  },
  {
    path: "/ko/tools/security-check",
    name: "보안 헤더 점검기",
    description: "HSTS, CSP, 클릭재킹 방지 등 HTTP 보안 헤더, 쿠키 속성, HTTPS 강제 리다이렉트를 수동적으로 확인해 A~F 등급을 매긴다. 침투 테스트가 아니다.",
  },
  {
    path: "/ko/tools/adsense-precheck",
    name: "애드센스 사전 점검기",
    description: "다른 사이트의 애드센스 심사 준비 상태(콘텐츠 양, 정책 페이지, 크롤러 접근, 작성자 신호 등)를 정적 분석해 점수와 개선점을 준다.",
  },
  {
    path: "/ko/tools/llms-txt-generator",
    name: "llms.txt 생성기",
    description: "사이트 이름·요약·주요 페이지를 입력하면 표준 형식의 llms.txt 파일을 만들어 준다. 브라우저 안에서만 동작한다.",
  },
  {
    path: "/ko/tools/site-check",
    name: "사이트 점검 센터",
    description: "위 진단 도구들을 한곳에 모은 허브 페이지.",
  },
] as const;

export function guideUrl(category: string, slug: string): string {
  return absoluteUrl(`/ko/guides/${category}/${encodeURIComponent(slug)}`);
}

export function historyUrl(slug: string): string {
  return absoluteUrl(`/ko/history/${encodeURIComponent(slug)}`);
}

/** 공개(색인 대상) 가이드, 최신순 */
export function publicGuides() {
  return loadGuideFiles().filter((g) => g.is_indexable);
}

export function publicLogs() {
  return loadLogFiles();
}

export interface FeedItem {
  title: string;
  url: string;
  description: string;
  category: string;
  published: Date;
  updated: Date;
}

/** RSS용 — 가이드와 개발 기록을 합쳐 최신순 */
export function getFeedItems(limit = 50): FeedItem[] {
  const guides: FeedItem[] = publicGuides().map((g) => ({
    title: g.title,
    url: guideUrl(g.category, g.slug),
    description: g.excerpt,
    category: getGuideCategoryLabel(g.category),
    published: new Date(g.created_at),
    updated: getPostLastModified(g),
  }));
  const logs: FeedItem[] = publicLogs().map((l) => ({
    title: l.title,
    url: historyUrl(l.slug),
    description: l.summary,
    category: "개발 기록",
    published: new Date(l.work_date),
    updated: new Date(l.work_date),
  }));
  return [...guides, ...logs]
    .sort((a, b) => b.published.getTime() - a.published.getTime())
    .slice(0, limit);
}

function formatDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function buildLlmsTxt(): string {
  const guides = publicGuides();
  const lines: string[] = [`# ${SITE_NAME}`, "", `> ${SITE_SUMMARY}`, ""];

  lines.push(
    `운영자: ${AUTHOR_NAME} (1인 개발·운영). 모든 페이지는 /ko 아래 한국어로만 제공한다. 가이드 본문 전체는 ${absoluteUrl("/llms-full.txt")} 에 있다.`,
    "",
  );

  lines.push("## 가이드", "");
  lines.push(`- [가이드 전체](${absoluteUrl("/ko/guides")}): 카테고리 3개(SEO·GEO, 웹 보안, 성능·접근성)의 실무 가이드 목록`);
  for (const cat of GUIDE_CATEGORIES) {
    lines.push(`- [${cat.label}](${absoluteUrl(`/ko/guides/${cat.slug}`)}): ${cat.description}`);
  }
  lines.push("");

  for (const cat of GUIDE_CATEGORIES) {
    const inCat = guides.filter((g) => g.category === cat.slug);
    if (inCat.length === 0) continue;
    lines.push(`### ${cat.label}`, "");
    for (const g of inCat) {
      const desc = g.excerpt ? `: ${g.excerpt}` : "";
      lines.push(`- [${g.title}](${guideUrl(g.category, g.slug)})${desc}`);
    }
    lines.push("");
  }

  lines.push("## 무료 진단 도구", "");
  lines.push("로그인 없이 무료. 입력한 URL의 페이지 원문은 저장하지 않는다(분석 결과만 URL 기준으로 잠시 캐시).", "");
  for (const tool of TOOLS) {
    lines.push(`- [${tool.name}](${absoluteUrl(tool.path)}): ${tool.description}`);
  }
  lines.push("");

  const logs = publicLogs();
  if (logs.length > 0) {
    lines.push("## 개발 기록", "");
    for (const l of logs) {
      lines.push(`- [${l.title}](${historyUrl(l.slug)}) (${formatDate(new Date(l.work_date))}): ${l.summary}`);
    }
    lines.push("");
  }

  lines.push("## Optional", "");
  lines.push(`- [About](${absoluteUrl("/ko/about")}): 운영자 소개와 사이트 운영 원칙`);
  lines.push(`- [문의](${absoluteUrl("/ko/contact")}): 연락처`);
  lines.push(`- [개인정보처리방침](${absoluteUrl("/ko/privacy")})`);
  lines.push(`- [사이트맵](${absoluteUrl("/sitemap.xml")})`);
  lines.push(`- [RSS 피드](${absoluteUrl("/feed.xml")})`);
  lines.push("");

  return lines.join("\n");
}

export function buildLlmsFullTxt(): string {
  const parts: string[] = [`# ${SITE_NAME}`, "", `> ${SITE_SUMMARY}`, ""];

  for (const g of publicGuides()) {
    parts.push(
      "---",
      "",
      `# ${g.title}`,
      "",
      `- URL: ${guideUrl(g.category, g.slug)}`,
      `- 카테고리: ${getGuideCategoryLabel(g.category)}`,
      `- 작성자: ${AUTHOR_NAME}`,
      `- 작성일: ${formatDate(new Date(g.created_at))}`,
      `- 수정일: ${formatDate(getPostLastModified(g))}`,
      "",
      g.content,
      "",
    );
  }

  for (const l of publicLogs()) {
    parts.push(
      "---",
      "",
      `# [개발 기록] ${l.title}`,
      "",
      `- URL: ${historyUrl(l.slug)}`,
      `- 작업일: ${formatDate(new Date(l.work_date))}`,
      "",
      l.content,
      "",
    );
  }

  return parts.join("\n");
}
