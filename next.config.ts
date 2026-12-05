import type { NextConfig } from "next";

// 백엔드(Spring)는 별도 프로세스로 8080 에서 돈다. /api/*(와 소셜 로그인 경로)를 그쪽으로 프록시해서
// 브라우저 입장에서는 모두 같은 오리진(localhost:3000)이 되게 한다.
//
// 이렇게 하면 세션 쿠키(JSESSIONID)와 CSRF 쿠키(XSRF-TOKEN)가 별도 설정 없이 그대로 붙고,
// CORS 프리플라이트도 타지 않는다. 프론트 코드에서는 항상 상대경로("/api/v1/...")만 쓴다.
const BACKEND_ORIGIN = process.env.BACKEND_ORIGIN ?? "http://localhost:8080";

const nextConfig: NextConfig = {
  // 운영 이미지(Dockerfile)용. next build 가 실행에 필요한 파일만 .next/standalone 에 모아 `node server.js` 로 뜨게 한다.
  // next dev 에는 영향이 없다. 주의: rewrites 는 이 빌드 때 계산되어 박히므로 BACKEND_ORIGIN 은 빌드 인자로 준다.
  output: "standalone",
  experimental: {
    // rewrites 프록시가 백엔드로 넘기는 요청 본문의 상한. Next 는 기본 10MB 를 넘는 본문을 잘라서 넘기고
    // (Content-Length 는 그대로라 백엔드는 나머지를 기다리다 끊긴다), 그 결과 9.99MB·10MB 이미지 업로드가
    // 빈 500 으로 실패했다(실측). 백엔드 요청 상한 = 파일 상한(app.upload.max-file-size, 기본 10MB) + 1MB 와
    // 같은 값으로 둔다. 둘 다 1024 단위라 "11mb" = 11,534,336 바이트로 일치한다.
    // 백엔드 파일 상한을 바꾸면 이 값도 (새 상한 + 1MB) 로 함께 바꾼다 — 작으면 위 증상이 돌아온다.
    proxyClientMaxBodySize: "11mb",
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${BACKEND_ORIGIN}/api/:path*`,
      },
      // 소셜 로그인. API 호출이 아니라 브라우저가 페이지째 이동하는 경로다.
      //   /oauth2/authorization/{제공자} : 로그인 시작 → 백엔드가 제공자 로그인 화면으로 302
      //   /login/oauth2/code/{제공자}    : 제공자가 돌려보내는 콜백 → 백엔드가 판정 후 프론트 화면으로 302
      // 302 와 Set-Cookie 는 그대로 브라우저에 전달된다(실측). 콜백 주소가 3000 이라 네이버 개발자센터에도
      // http://localhost:3000/login/oauth2/code/naver 로 등록한다. /login 화면과는 경로가 겹치지 않는다.
      {
        source: "/oauth2/:path*",
        destination: `${BACKEND_ORIGIN}/oauth2/:path*`,
      },
      {
        source: "/login/oauth2/:path*",
        destination: `${BACKEND_ORIGIN}/login/oauth2/:path*`,
      },
    ];
  },
};

export default nextConfig;