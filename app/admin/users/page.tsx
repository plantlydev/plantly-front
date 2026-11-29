import type { Metadata } from "next";
import { Suspense } from "react";
import AdminUsers from "@/components/AdminUsers";

export const metadata: Metadata = {
  title: "회원 관리 — 플랜틀리",
};

/**
 * 관리자 회원 목록. 틀만 있는 서버 컴포넌트이고 본문은 `components/AdminUsers.tsx` 다.
 * 본문이 `useSearchParams()`(검색어·페이지)를 써서 Suspense 경계가 필요하다 — 이유는 `app/companies/page.tsx` 주석.
 */
export default function AdminUsersPage() {
  return (
    <Suspense fallback={<div className="px-4 py-16 sm:px-[30px]" aria-busy />}>
      <AdminUsers />
    </Suspense>
  );
}
