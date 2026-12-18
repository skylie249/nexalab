import "server-only";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

// service-role 키 클라이언트 — RLS를 우회한다. 관리자 기능은 2026-12-18 삭제됐고, 지금은 방문 통계
// RPC(api/stats/track)만 쓴다. 쓰기 범위를 넓히는 새 용도를 추가하지 말 것. "server-only" 임포트로
// 클라이언트 번들에 실수로 포함되면 빌드 자체가 실패하도록 막는다.
export const supabaseAdmin = createClient(
  supabaseUrl || "https://placeholder.supabase.co",
  serviceRoleKey || "placeholder-key",
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);
