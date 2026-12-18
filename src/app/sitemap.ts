import type { MetadataRoute } from "next";
import { SITE_URL, isLocaleIndexable } from "@/lib/seo";
import { getAllHistoryEntries } from "@/lib/history";
import { GUIDE_CATEGORIES, getGuideSitemapEntries } from "@/lib/guides";

// 가이드·개발 기록이 content/ 마크다운 파일이라(2026-12-18) 글을 추가하면 재배포되고,
// 사이트맵도 그 빌드에서 함께 다시 만들어진다 — ISR이 필요 없다.

// 영문판(/en) 제거(2026-11-26) — 로케일이 ko 하나뿐이라 필터는 더 이상 실질적인 의미가 없지만
// isLocaleIndexable을 호출부에서 바로 없애는 대신 함수 형태를 유지해 당장은 그대로 둔다.
const LOCALES = (["ko"] as const).filter(isLocaleIndexable);

// lastmod는 "실제 내용이 바뀐 날짜"만 넣는다. 빌드 시각을 넣으면 매 배포마다 전 URL이 같은 시각으로
// 바뀌어 구글이 lastmod 신호 자체를 무시하게 된다. 콘텐츠 목록 페이지(홈/블로그/빌드로그)는 최신 글
// 날짜를 따르고, 나머지 정적 페이지는 신뢰할 만한 수정일이 없으므로 lastmod를 생략한다.
// (changefreq/priority는 구글이 사용하지 않아 넣지 않음)
// ai-apps/biz는 About으로 병합(2026-11-26)되며 사이트맵에서 제외. 견적서/손익계산기/제안서/
// 업무유틸/기능항목생성기는 2026-11-27 도구 자체가 삭제되어 더 이상 목록에 없다.
const STATIC_PATHS = [
  "/tools/seo-geo-checker",
  "/tools/llms-txt-generator",
  "/tools/adsense-precheck",
  "/tools/security-check",
  "/tools/site-check",
  "/tools/site-check/all-in-one",
  "/about",
  "/contact",
  "/privacy",
];

function maxDate(dates: Date[]): Date | undefined {
  if (dates.length === 0) return undefined;
  return new Date(Math.max(...dates.map((d) => d.getTime())));
}

export default function sitemap(): MetadataRoute.Sitemap {
  // created_at/updated_at 대신 실제 작업일(workDate)을 lastmod로 쓴다
  const historyEntries: MetadataRoute.Sitemap = getAllHistoryEntries().map((entry) => ({
    url: `${SITE_URL}/ko/history/${entry.slug}`,
    lastModified: new Date(entry.work_date),
  }));
  const historyDatesByLocale: Record<string, Date[]> = {
    ko: historyEntries.map((e) => e.lastModified as Date),
  };

  const guides = getGuideSitemapEntries();
  const guideEntries: MetadataRoute.Sitemap = guides.map((guide) => ({
    url: `${SITE_URL}/ko/guides/${guide.category}/${encodeURIComponent(guide.slug)}`,
    lastModified: guide.lastModified,
  }));
  const latestGuideByLocale: Record<string, Date[]> = { ko: guides.map((g) => g.lastModified) };

  const staticEntries: MetadataRoute.Sitemap = [];
  for (const locale of LOCALES) {
    const latestHistory = maxDate(historyDatesByLocale[locale] ?? []);
    const latestGuide = maxDate(latestGuideByLocale[locale] ?? []);
    staticEntries.push(
      {
        url: `${SITE_URL}/${locale}`,
        lastModified: maxDate([latestHistory, latestGuide].filter((d): d is Date => !!d)),
      },
      { url: `${SITE_URL}/${locale}/history`, lastModified: latestHistory },
      { url: `${SITE_URL}/${locale}/guides`, lastModified: latestGuide },
      ...GUIDE_CATEGORIES.map((cat) => ({ url: `${SITE_URL}/${locale}/guides/${cat.slug}` })),
      ...STATIC_PATHS.map((path) => ({ url: `${SITE_URL}/${locale}${path}` })),
    );
  }

  return [...staticEntries, ...historyEntries, ...guideEntries];
}
