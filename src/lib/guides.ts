import { loadGuideFiles, type GuideFile } from "@/lib/content";
import { getPostLastModified } from "@/lib/postIndexing";

// 가이드 카테고리 4개는 CLAUDE.md가 고정한 값이라 코드에 둔다.
// 글 자체는 content/guides/<category>/<slug>.md 파일에서 읽는다(src/lib/content.ts).
export const GUIDE_CATEGORIES = [
  {
    slug: "seo-geo",
    label: "SEO·GEO",
    description: "검색엔진과 AI 크롤러에 사이트가 어떻게 보이는지, 어디서 막히는지를 다루는 글을 모읍니다.",
  },
  {
    slug: "security",
    label: "웹 보안",
    description: "HTTP 보안 헤더, 쿠키 설정, 흔한 취약점 점검 같은 실무 보안 체크리스트를 다룹니다.",
  },
  {
    slug: "performance-a11y",
    label: "성능·접근성",
    description: "로딩 속도, 접근성(A11y) 기준 같은 사용자 체감 품질을 점검하고 개선하는 글을 모읍니다.",
  },
  {
    slug: "adsense-ops",
    label: "애드센스·사이트 운영",
    description: "애드센스 심사 기준, 사이트 운영 중 겪는 실무 이슈와 그 해결 과정을 다룹니다.",
  },
] as const;

export type GuideCategorySlug = (typeof GUIDE_CATEGORIES)[number]["slug"];

export function isGuideCategory(value: string): value is GuideCategorySlug {
  return GUIDE_CATEGORIES.some((c) => c.slug === value);
}

export function getGuideCategoryLabel(slug: string): string {
  return GUIDE_CATEGORIES.find((c) => c.slug === slug)?.label ?? slug;
}

export function getGuideCategoryDescription(slug: string): string {
  return GUIDE_CATEGORIES.find((c) => c.slug === slug)?.description ?? "";
}

export type GuideSummary = Omit<GuideFile, "content" | "tags">;

function toSummary(g: GuideFile): GuideSummary {
  const { id, slug, title, excerpt, category, created_at, updated_at, is_indexable } = g;
  return { id, slug, title, excerpt, category, created_at, updated_at, is_indexable };
}

// 카테고리 폴더 이름이 4개 slug 밖이면 빌드를 멈춘다(오타로 글이 사라지는 일 방지).
function loadGuides(): GuideFile[] {
  const guides = loadGuideFiles();
  for (const g of guides) {
    if (!isGuideCategory(g.category)) throw new Error(`알 수 없는 가이드 카테고리: ${g.category} (${g.slug})`);
  }
  return guides;
}

/** 목록에 보일 가이드(색인 제외 글은 뺌), 최신순. */
function listedGuides(): GuideFile[] {
  return loadGuides().filter((g) => g.is_indexable);
}

export function getGuidesByCategory(
  category: GuideCategorySlug,
  { limit = 10, offset = 0 }: { limit?: number; offset?: number } = {},
): { guides: GuideSummary[]; totalCount: number } {
  const all = listedGuides().filter((g) => g.category === category);
  return { guides: all.slice(offset, offset + limit).map(toSummary), totalCount: all.length };
}

export function getRecentGuides(limit = 3): GuideSummary[] {
  return listedGuides().slice(0, limit).map(toSummary);
}

/** 상세 페이지용 — 색인 제외 글도 URL로는 열린다(noindex). */
export function getGuide(category: string, slug: string): GuideFile | null {
  return loadGuides().find((g) => g.category === category && g.slug === slug) ?? null;
}

export function getAllGuideParamsForStaticParams(): { category: string; slug: string }[] {
  return loadGuides().map(({ category, slug }) => ({ category, slug }));
}

export function getGuideSitemapEntries(): { category: string; slug: string; lastModified: Date }[] {
  return listedGuides().map((g) => ({
    category: g.category,
    slug: g.slug,
    lastModified: getPostLastModified(g),
  }));
}
