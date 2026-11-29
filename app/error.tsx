"use client";

import Link from "next/link";
import { useEffect } from "react";
import { RefreshIcon, WarningIcon } from "@/components/icons";

/**
 * 페이지 안에서 처리하지 못한 오류(렌더 중 예외 등). 정본은 Claude Design **"플랜틀리 404 오류 화면"** 의 error 상태.
 * 루트 레이아웃 안에 그려지므로 헤더는 그대로 나온다. 레이아웃 자체가 깨진 경우는 `global-error.tsx` 가 맡는다.
 *
 * `error.message` 는 화면에 그리지 않는다 — 내부 정보(경로·쿼리·스택 일부)가 사용자에게 보일 수 있다.
 * 개발 중 확인은 콘솔로만 한다(운영 빌드의 서버 오류는 message 가 이미 가려져 오고 digest 만 남는다).
 *
 * 클라이언트 컴포넌트여야 한다(Next 규칙 — reset 을 눌러 다시 그리게 하는 게 브라우저 쪽 동작이다).
 */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="px-4 py-16 sm:px-[30px]">
      <div className="blueprint mx-auto flex max-w-[560px] flex-col items-center gap-3 px-6 pt-11 pb-10 text-center">
        <div className="mb-0.5 grid size-16 place-items-center rounded-xl border border-brand-300 bg-brand-100">
          <WarningIcon size={30} className="text-brand-700" />
        </div>
        <p className="kick text-brand-700">Error</p>
        <h1 className="text-[26px] leading-[1.2]">문제가 발생했습니다.</h1>
        <p className="text-sm leading-[1.6] text-ink/60">잠시 후 다시 시도해 주세요.</p>
        <div className="mt-2.5 flex flex-col gap-2 self-stretch sm:flex-row sm:self-auto">
          <button type="button" className="btn btn-primary justify-center px-[22px]" onClick={reset}>
            <RefreshIcon size={14} strokeWidth={1.7} />
            다시 시도
          </button>
          <Link href="/" className="btn btn-secondary justify-center">
            홈으로
          </Link>
        </div>
      </div>
    </div>
  );
}
