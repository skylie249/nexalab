-- ============================================================
-- categories 테이블 RLS 활성화 + 공개 읽기 전용 정책
-- (posts 테이블은 2026-12-18 삭제 — 글은 content/ 마크다운 파일로 관리)
-- Supabase 대시보드 > SQL Editor 에서 실행하세요.
-- ============================================================

-- categories: 전체 공개 (supabase-healthcheck 워크플로우가 이 테이블로 핑을 보냄) (민감 정보 없음)
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read categories" ON categories;
CREATE POLICY "Public can read categories"
ON categories
FOR SELECT
TO anon, authenticated
USING (true);

-- INSERT/UPDATE/DELETE 정책은 의도적으로 추가하지 않습니다.
-- 정책이 없는 쓰기 작업은 anon/authenticated 역할에 대해 자동으로 차단됩니다.
