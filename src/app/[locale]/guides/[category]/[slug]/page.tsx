import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import ArticleHeader from "@/components/ArticleHeader";
import AdSlot from "@/components/AdSlot";
import TagList from "@/components/TagList";
import GuideCard from "@/components/GuideCard";
import Sidebar from "@/components/Sidebar";
import JsonLd from "@/components/JsonLd";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import "highlight.js/styles/github-dark.css";
import type { Locale } from "@/i18n/routing";
import { NOINDEX_FOLLOW, SITE_NAME, absoluteUrl, buildAlternates } from "@/lib/seo";
import { getPostLastModified } from "@/lib/postIndexing";
import { calculateReadTimeMinutes } from "@/lib/readTime";
import { decodeSlugParam } from "@/lib/postSlug";
import {
  getAllGuideParamsForStaticParams,
  getGuide as getGuideFile,
  getGuideCategoryLabel,
  getGuidesByCategory,
  isGuideCategory,
} from "@/lib/guides";
import styles from "./page.module.css";

// content/guides의 마크다운 파일로 빌드 때 전부 정적 생성한다. 파일에 없는 slug는 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return getAllGuideParamsForStaticParams();
}

// 라우트 파라미터가 퍼센트 인코딩된 채로 들어올 수 있어(한글 slug) 파일의 slug와 맞추려면 디코딩한다.
function getGuide(category: string, slugParam: string) {
  return getGuideFile(category, decodeSlugParam(slugParam));
}

function buildDescription(post: { excerpt: string; content: string }): string {
  if (post.excerpt) return post.excerpt;
  if (post.content) return post.content.replace(/[#*`>_-]/g, "").slice(0, 150).trim() + "...";
  return "";
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; category: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, category, slug: slugParam } = await params;
  if (!isGuideCategory(category)) return { robots: { index: false, follow: false } };

  const post = getGuide(category, slugParam);
  if (!post) return { robots: { index: false, follow: false } };

  const slug = post.slug;
  const title = `${post.title} - ${SITE_NAME}`;
  const description = buildDescription(post);
  const url = absoluteUrl(`/${locale}/guides/${category}/${slug}`);
  const indexable = post.is_indexable;

  return {
    title,
    description,
    ...(indexable ? {} : { robots: NOINDEX_FOLLOW }),
    alternates: buildAlternates(locale as Locale, `/guides/${category}/${slug}`),
    openGraph: {
      title: post.title,
      description,
      url,
      siteName: SITE_NAME,
      locale: "ko_KR",
      type: "article",
      publishedTime: post.created_at,
      modifiedTime: getPostLastModified(post).toISOString(),
      authors: ["Kim Ho-gyun"],
      tags: post.tags,
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description,
    },
  };
}

export default async function GuideDetail({
  params,
}: {
  params: Promise<{ locale: string; category: string; slug: string }>;
}) {
  const { locale, category, slug: slugParam } = await params;
  if (!isGuideCategory(category)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("guides");

  const post = getGuide(category, slugParam);
  if (!post) notFound();
  if (post.category !== category) notFound();

  const slug = post.slug;
  const categoryLabel = getGuideCategoryLabel(category);
  const guideUrl = absoluteUrl(`/${locale}/guides/${category}/${slug}`);

  const { guides: relatedGuides } = getGuidesByCategory(category, { limit: 4 });
  const otherGuides = relatedGuides.filter((g) => g.slug !== slug).slice(0, 3);

  return (
    <div className={styles.gridContainer}>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: post.title,
          description: buildDescription(post),
          datePublished: post.created_at,
          dateModified: getPostLastModified(post).toISOString(),
          author: { "@type": "Person", name: "Kim Ho-gyun", url: absoluteUrl(`/${locale}/about`) },
          publisher: {
            "@type": "Organization",
            name: SITE_NAME,
            logo: { "@type": "ImageObject", url: absoluteUrl("/icon.svg") },
          },
          mainEntityOfPage: { "@type": "WebPage", "@id": guideUrl },
          articleSection: categoryLabel,
          keywords: post.tags.join(", "),
          inLanguage: "ko-KR",
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: t("pageTitle"), item: absoluteUrl(`/${locale}/guides`) },
            { "@type": "ListItem", position: 2, name: categoryLabel, item: absoluteUrl(`/${locale}/guides/${category}`) },
            { "@type": "ListItem", position: 3, name: post.title, item: guideUrl },
          ],
        }}
      />
      <section className={styles.mainArea}>
        <ArticleHeader
          category={categoryLabel}
          title={post.title}
          author="Kim Ho-gyun"
          date={new Date(post.created_at).toLocaleDateString("ko-KR")}
          updatedDate={
            getPostLastModified(post).toDateString() !== new Date(post.created_at).toDateString()
              ? getPostLastModified(post).toLocaleDateString("ko-KR")
              : null
          }
          readTimeMinutes={calculateReadTimeMinutes(post.content)}
        />

        <AdSlot placement="articleTop" className={styles.topAd} />

        <article className={styles.articleContent}>
          <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]}>
            {post.content}
          </ReactMarkdown>
        </article>

        <TagList tags={post.tags} />

        <AdSlot placement="articleBottom" className={styles.multiplexAds} />

        {otherGuides.length > 0 && (
          <div>
            <h2 className={styles.relatedTitle}>{t("relatedGuidesTitle")}</h2>
            <div className={styles.relatedList}>
              {otherGuides.map((guide) => (
                <GuideCard
                  key={guide.id}
                  category={guide.category}
                  slug={guide.slug}
                  title={guide.title}
                  excerpt={guide.excerpt}
                  date={new Date(guide.created_at).toLocaleDateString("ko-KR")}
                />
              ))}
            </div>
          </div>
        )}
      </section>

      <div className={styles.sidebarWrapper}>
        <Sidebar isPostDetail={true} />
      </div>
    </div>
  );
}
