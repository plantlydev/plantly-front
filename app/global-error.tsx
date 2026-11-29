"use client";

import { useEffect } from "react";

/**
 * 루트 레이아웃(`app/layout.tsx` — 헤더·세션 관리) 자체가 깨졌을 때만 보이는 화면.
 * 정본은 Claude Design **"플랜틀리 404 오류 화면"** 의 global-error 상태.
 *
 * 레이아웃을 대신하므로 `<html>`·`<body>` 를 직접 그린다. 이 상황에서는 사이트 CSS·글꼴이 없을 수 있다고 보고
 * **인라인 스타일만** 쓴다(Tailwind 클래스·globals.css 에 기대지 않는다). 로고도 next/image 대신 평범한 <img>.
 *
 * "다시 시도(reset)" 가 아니라 새로고침이다 — 레이아웃까지 깨진 상태라 처음부터 다시 받는 쪽이 확실하다.
 * `error.message` 는 그리지 않는다(error.tsx 와 같은 이유).
 *
 * 개발 모드에서는 Next 오류 창이 먼저 떠서 이 화면이 잘 보이지 않는다. 확인은 운영 빌드(next build + next start)로 한다.
 */
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="ko">
      <body
        style={{
          margin: 0,
          background: "#fff",
          color: "#1d1f20",
          fontFamily: '"Noto Sans KR", system-ui, sans-serif',
          wordBreak: "keep-all",
        }}
      >
        <title>문제가 발생했습니다 — 플랜틀리</title>
        <main
          style={{
            minHeight: "100vh",
            boxSizing: "border-box",
            padding: "96px 16px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 12,
            textAlign: "center",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- 레이아웃이 깨진 상황이라 이미지 최적화에 기대지 않는다 */}
          <img src="/plantly-logo.png" alt="플랜틀리" style={{ height: 28, width: "auto", marginBottom: 20 }} />
          <h1 style={{ margin: 0, fontSize: 26, lineHeight: 1.2 }}>문제가 발생했습니다.</h1>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: "rgba(0,0,0,.6)" }}>페이지를 새로고침해 주세요.</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{
              marginTop: 8,
              padding: "10px 22px",
              border: "1px solid #0062f5",
              borderRadius: 8,
              background: "#0062f5",
              color: "#fff",
              font: "inherit",
              fontSize: 14,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            새로고침
          </button>
        </main>
      </body>
    </html>
  );
}
