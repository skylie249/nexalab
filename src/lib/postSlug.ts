// 한글 slug는 라우트 파라미터로 퍼센트 인코딩된 채 들어올 수 있어 파일의 slug와 맞추려고 디코딩
export function decodeSlugParam(param: string): string {
  if (!param.includes("%")) return param;
  try {
    return decodeURIComponent(param);
  } catch {
    return param;
  }
}
