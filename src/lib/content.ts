import "server-only";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { cache } from "react";

// 가이드·개발 기록은 저장소의 마크다운 파일(content/)에서 읽는다(2026-12-18).
// 관리자 로그인 + Supabase 글 CRUD를 없애 사이트에 로그인·쓰기 창구가 하나도 남지 않게 했다.
// 글 발행 = content/ 아래 .md 파일을 추가하고 git push → Vercel 빌드 때 정적 HTML로 생성된다.
//
// 파일 형식 (맨 위 --- 사이의 frontmatter는 한 줄에 `키: 값` 하나):
//   ---
//   title: "글 제목"
//   slug: "url-slug"
//   category: "seo-geo"            # 가이드만
//   excerpt: "목록·메타 설명"       # 가이드만
//   tags: ["SEO", "사이트맵"]       # 가이드만, 선택
//   createdAt: "2026-12-18"
//   updatedAt: "2026-12-20"        # 선택
//   indexable: true                # 선택, false면 noindex + 목록·사이트맵 제외
//   draft: true                    # 선택, true면 빌드에서 아예 빠짐(초안 보관용)
//   ---
// 값은 큰따옴표 문자열·배열(JSON 문법), true/false, 따옴표 없는 문자열 모두 된다.

const CONTENT_DIR = path.join(process.cwd(), "content");

type FrontmatterValue = string | boolean | string[];

function parseValue(raw: string): FrontmatterValue {
  const value = raw.trim();
  if (value === "true") return true;
  if (value === "false") return false;
  if (value.startsWith('"') || value.startsWith("[")) {
    try {
      return JSON.parse(value);
    } catch {
      throw new Error(`frontmatter 값을 읽을 수 없습니다: ${value}`);
    }
  }
  return value;
}

function parseMarkdownFile(filePath: string): { data: Record<string, FrontmatterValue>; body: string } {
  const source = readFileSync(filePath, "utf8").replace(/^﻿/, "").replace(/\r\n/g, "\n");
  const match = source.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) throw new Error(`frontmatter(--- ... ---)가 없습니다: ${filePath}`);

  const data: Record<string, FrontmatterValue> = {};
  for (const line of match[1].split("\n")) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    const idx = line.indexOf(":");
    if (idx === -1) throw new Error(`frontmatter 줄 형식 오류(${filePath}): ${line}`);
    data[line.slice(0, idx).trim()] = parseValue(line.slice(idx + 1));
  }
  return { data, body: match[2].trim() };
}

function requireString(data: Record<string, FrontmatterValue>, key: string, filePath: string): string {
  const value = data[key];
  if (typeof value !== "string" || !value) throw new Error(`frontmatter '${key}'가 필요합니다: ${filePath}`);
  return value;
}

function listMarkdownFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return listMarkdownFiles(full);
    return entry.name.endsWith(".md") ? [full] : [];
  });
}

export interface GuideFile {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  tags: string[];
  content: string;
  created_at: string;
  updated_at: string | null;
  is_indexable: boolean;
}

export interface LogFile {
  slug: string;
  title: string;
  summary: string;
  work_date: string;
  content: string;
}

const byNewest = <T>(getDate: (item: T) => string) => (a: T, b: T) =>
  new Date(getDate(b)).getTime() - new Date(getDate(a)).getTime();

export const loadGuideFiles = cache((): GuideFile[] => {
  const guides = listMarkdownFiles(path.join(CONTENT_DIR, "guides"))
    .map((filePath) => {
      const { data, body } = parseMarkdownFile(filePath);
      if (data.draft === true) return null;
      const slug = requireString(data, "slug", filePath);
      const category = requireString(data, "category", filePath);
      // 폴더 이름과 category가 다르면 실수일 가능성이 커서 빌드를 멈춘다.
      if (path.basename(path.dirname(filePath)) !== category) {
        throw new Error(`category(${category})와 폴더 이름이 다릅니다: ${filePath}`);
      }
      const guide: GuideFile = {
        id: `${category}/${slug}`,
        slug,
        title: requireString(data, "title", filePath),
        excerpt: typeof data.excerpt === "string" ? data.excerpt : "",
        category,
        tags: Array.isArray(data.tags) ? data.tags : [],
        content: body,
        created_at: requireString(data, "createdAt", filePath),
        updated_at: typeof data.updatedAt === "string" ? data.updatedAt : null,
        is_indexable: data.indexable !== false,
      };
      return guide;
    })
    .filter((g): g is GuideFile => g !== null);

  const seen = new Set<string>();
  for (const g of guides) {
    if (seen.has(g.id)) throw new Error(`같은 category/slug 글이 두 개 있습니다: ${g.id}`);
    seen.add(g.id);
  }
  return guides.sort(byNewest((g) => g.created_at));
});

export const loadLogFiles = cache((): LogFile[] => {
  const logs = listMarkdownFiles(path.join(CONTENT_DIR, "logs"))
    .map((filePath) => {
      const { data, body } = parseMarkdownFile(filePath);
      if (data.draft === true) return null;
      const log: LogFile = {
        slug: requireString(data, "slug", filePath),
        title: requireString(data, "title", filePath),
        summary: requireString(data, "summary", filePath),
        work_date: requireString(data, "workDate", filePath),
        content: body,
      };
      return log;
    })
    .filter((l): l is LogFile => l !== null);

  const slugs = new Set(logs.map((l) => l.slug));
  if (slugs.size !== logs.length) throw new Error("content/logs에 slug가 겹치는 글이 있습니다.");
  return logs.sort(byNewest((l) => l.work_date));
});
