import type { Metadata } from "next";
import { Suspense } from "react";
import MyFavorites from "@/components/MyFavorites";

export const metadata: Metadata = {
  title: "즐겨찾기 — 플랜틀리",
};

/**
 * 내 즐겨찾기 목록. 틀만 있는 서버 컴포넌트이고 본문은 `components/MyFavorites.tsx` 다.
 * 본문이 `useSearchParams()`(페이지 번호)를 써서 Suspense 경계가 필요하다 — 이유는 `app/companies/page.tsx` 주석.
 *
 * `/companies/[id]` 보다 정적 세그먼트 `favorites` 가 먼저 매칭된다(백엔드 `GET /companies/favorites` 와 같은 구조).
 */
export default function MyFavoritesPage() {
  return (
    <Suspense fallback={<div className="px-4 py-16 sm:px-[30px]" aria-busy />}>
      <MyFavorites />
    </Suspense>
  );
}
