import type { Metadata } from "next";
import Link from "next/link";
import { SearchIcon } from "@/components/icons";

export const metadata: Metadata = {
  title: "페이지를 찾을 수 없습니다 — 플랜틀리",
};

/**
 * 404. 없는 주소이거나 어디선가 `notFound()` 를 부르면 보인다. 정본은 Claude Design **"플랜틀리 404 오류 화면"**.
 * 루트 레이아웃 안에 그려지므로 헤더는 그대로 나온다.
 *
 * 화면 안에서 API 404 를 받아 그리는 기존 안내("존재하지 않는 회사입니다." 등)는 이 파일과 무관하다 — 그대로 둔다.
 * 방안지 배경은 다른 화면과 같은 이유로 쓰지 않는다(globals.css 주석).
 */
export default function NotFound() {
  return (
    <div className="px-4 py-16 sm:px-[30px]">
      <div className="blueprint mx-auto flex max-w-[560px] flex-col items-center gap-3 border-dashed px-6 pt-11 pb-10 text-center">
        <p className="kick text-brand-700">Error 404 · Not Found</p>
        <p aria-hidden className="font-heading text-[68px] leading-none font-semibold tracking-[0.02em] text-brand-800 sm:text-[88px]">
          4<span className="text-brand">0</span>4
        </p>
        <h1 className="mt-1.5 text-[26px] leading-[1.2]">페이지를 찾을 수 없습니다.</h1>
        <p className="text-sm leading-[1.6] text-ink/60">주소가 바뀌었거나 삭제된 페이지입니다.</p>
        <div className="mt-2.5 flex flex-col gap-2 self-stretch sm:flex-row sm:self-auto">
          <Link href="/" className="btn btn-primary justify-center px-[22px]">
            홈으로
          </Link>
          <Link href="/companies" className="btn btn-secondary justify-center">
            <SearchIcon size={14} strokeWidth={1.6} />
            기업 찾기
          </Link>
        </div>
      </div>
    </div>
  );
}
