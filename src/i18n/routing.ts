import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  // 영문판(/en) 제거(2026-11-26) — 사이트 주제를 한국어 단일 가이드로 재편.
  // /ko 접두사 제거는 보류 중이라 localePrefix는 "always" 유지(제거하려면 전체 URL 301 이전이 필요).
  locales: ["ko"],
  defaultLocale: "ko",
  localePrefix: "always",
  // 기본값은 secure 속성이 빠져 있어(next-intl 기본: { name: "NEXT_LOCALE", sameSite: "lax" }),
  // HTTPS 연결이 아니어도 쿠키가 전송될 수 있었다. 이 프로젝트는 전 구간 HTTPS라 secure를 명시한다.
  localeCookie: { sameSite: "lax", secure: true },
});

export type Locale = (typeof routing.locales)[number];
