# CLAUDE.md — nexalab.app

이 저장소는 nexalab.app(Next.js App Router, Vercel 배포, Cloudflare DNS, Supabase)이다.
nexalab.app 자체의 **애드센스 광고·심사는 진행하지 않기로 했다**(2026-12-18). 광고 코드, ads.txt, 광고 슬롯, 애드센스 관련 글을 다시 넣지 않는다.
단, 다른 사이트를 점검해 주는 **애드센스 사전 점검기 도구**(`/ko/tools/adsense-precheck`, 통합 점검의 애드센스 항목)는 유지한다.
아래 결정 사항을 어기는 변경은 하지 말고, 필요하면 먼저 물어본다.

## 사이트 방향 (확정)

- 사이트 주제는 **웹사이트 운영·진단 실무 가이드** 하나다.
- 가이드 카테고리는 3개다. slug는 아래를 쓴다. (`adsense-ops`는 2026-12-18 삭제, 옛 URL은 `/ko/guides`로 301)
  - `seo-geo` — SEO·GEO
  - `security` — 웹 보안
  - `performance-a11y` — 성능·접근성
- 언어는 **한국어만** 쓴다. 영문판(`/en`)은 없앤다.

## URL·라우팅 규칙

- 가이드 URL: `/ko/guides`, `/ko/guides/[category]`, `/ko/guides/[category]/[slug]`
- `/en/*`는 같은 경로의 `/ko/*`로 **301** 리다이렉트한다 (`next.config` redirects 또는 미들웨어).
- hreflang 태그, 사이트맵의 `/en` 항목, 언어 전환 버튼은 제거한다. 새 코드에 `/en`이나 다국어 분기를 추가하지 않는다.
- `/ai-apps`, `/biz`는 내용을 About으로 합치고 원래 URL은 About으로 301 리다이렉트한다.
- `/ko` 접두사를 없애는 작업은 보류 중이다. 하려면 먼저 물어본다.

## 렌더링

- 가이드와 개발 기록 페이지는 반드시 **SSG 또는 ISR**로 만든다. 본문이 서버 HTML에 들어 있어야 한다.
- 본문을 클라이언트에서 fetch해서 그리는 방식은 쓰지 않는다. 크롤러가 본문을 못 읽으면 '콘텐츠 없음'으로 판정된다.
- 가이드 글에는 Article 구조화 데이터(JSON-LD), 작성자, 작성일·수정일을 넣는다.

## 데이터

- 관리자 로그인과 글 CRUD는 **삭제했다**(2026-12-18, 계정 탈취·비밀번호 유출 위험 제거). 로그인 화면, 관리자 화면, 글을 쓰는 API를 다시 만들지 않는다.
- 글은 저장소의 마크다운 파일로 관리하고 git push로 발행한다. 빌드할 때 정적 HTML로 만들어진다.
  - 가이드: `content/guides/<category>/<slug>.md` (폴더 이름 = category slug)
  - 개발 기록: `content/logs/<slug>.md` (메뉴 이름은 '개발 기록', URL은 `/ko/history/*`)
  - frontmatter 형식은 `src/lib/content.ts` 맨 위 주석을 따른다. `draft: true`면 빌드에서 빠진다.
- Supabase는 진단 도구 캐시와 방문 통계에만 쓴다. RLS를 켠 상태를 유지한다. 서버 전용 키(service_role)는 클라이언트 번들에 들어가면 안 된다.

## 메뉴·홈

- 메인 메뉴: 가이드(카테고리 3개) · 진단 도구 · 개발 기록 · About
- 홈 상단에는 최신 가이드 글과 대표 진단 도구를 보여 준다.

## 도구 페이지

- 현재 도구는 진단 도구뿐이다. 견적서 생성기·손익 계산기·제안서·업무 유틸·기능 항목 생성기·보고서 다듬기는 삭제했고, 옛 URL은 `/ko`로 301 리다이렉트한다. 삭제한 도구를 되살리거나 링크하지 않는다.
- **설명 보강 대상**(색인 유지): `seo-geo-checker`, `llms-txt-generator`, `adsense-precheck`, `security-check`, `site-check`, `site-check/all-in-one`
  - 도구 아래에 1,000~1,500자 설명을 붙인다: 무엇을 점검하는지 → 결과 읽는 법 → 자주 나오는 문제와 해결법 → FAQ → 관련 가이드 2~3편 링크.
  - 설명 텍스트도 서버 HTML에 들어 있어야 한다.

## 글 작성 기준 (글 초안을 도울 때)

- 한국어, 편당 2,000자 이상.
- 일반론보다 직접 겪은 사례, 수치, 실패담 위주로 쓴다. 저자가 넣을 스크린샷이나 nexalab 도구 진단 결과 자리를 표시해 둔다.
- 글마다 관련 nexalab 도구 링크와 같은 카테고리 글 링크를 각각 2개 이상 넣는다.
- 글을 자동 생성해서 그대로 발행하는 파이프라인은 만들지 않는다. 초안은 항상 사람이 다듬은 뒤 발행한다.

## 작업 후 확인

- `curl -I https://www.nexalab.app/en/tools/security-check` → 301, Location이 `/ko/...`인지
- 수정한 페이지의 HTML 소스에 본문 텍스트가 있는지
- `sitemap.xml`에 `/en`과 noindex 페이지가 없는지
