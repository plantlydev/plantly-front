# syntax=docker/dockerfile:1
#
# 프론트 운영 이미지. 개발 PC 에서 빌드해 ECR 로 올리고, EC2(t3, x86)가 받아 백엔드 저장소 deploy/ 의 compose 로 띄운다.
#   docker build --platform linux/amd64 -t plantly-front .
# 빌드 때 인터넷이 필요하다 — npm 레지스트리와, next/font/google 이 폰트를 받아 번들에 넣는다(실행 중에는 외부로 나가지 않는다).
# 빌드 때 백엔드는 필요 없다 — 데이터 호출은 전부 브라우저(클라이언트 컴포넌트)에서 한다.

# ===== 의존성 =====
# lock 파일만으로 설치해 두면 소스만 바뀐 빌드는 이 층을 캐시에서 쓴다.
# 컨테이너 안에서 설치해야 musl 용 네이티브 바이너리(swc·sharp·lightningcss·tailwind oxide)가 깔린다 — 호스트 node_modules 는 쓰지 않는다.
# devDependencies(tailwind·typescript)는 빌드에 필요하고, 실행 이미지에는 standalone 이 추린 것만 들어간다.
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci

# ===== 빌드 =====
FROM node:22-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
# next.config.ts 의 rewrites(/api, /oauth2, /login/oauth2)가 빌드 때 이 값으로 박힌다(routes-manifest.json).
# 실행할 때 바꿔도 반영되지 않으므로 실행 단계에는 두지 않는다. 기본값은 운영 compose 의 서비스 이름이다 —
# 비워 두면 next.config.ts 의 로컬 기본값(localhost:8080)이 박혀 컨테이너 안에서 API 가 전부 실패한다.
ARG BACKEND_ORIGIN=http://backend:8080
ENV BACKEND_ORIGIN=${BACKEND_ORIGIN}
# NEXT_PUBLIC_LOCAL_LOGIN(이메일 로그인 폼)은 일부러 받지 않는다. .env* 는 .dockerignore 로 빠진다.
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# ===== 실행 =====
FROM node:22-alpine
WORKDIR /app
# HOSTNAME 은 Docker 가 컨테이너 ID 로 채우므로 덮어야 모든 인터페이스에서 받는다. compose 에서 다시 덮지 않는다.
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000

# 앱 파일은 root 소유로 두어 실행 사용자가 고칠 수 없게 한다. 쓰는 곳은 이미지 최적화 캐시(.next/cache) 하나뿐이다.
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
RUN mkdir -p .next/cache && chown node:node .next/cache

# node 이미지에 있는 node 사용자(uid 1000)로 돌린다.
USER node
EXPOSE 3000

# exec 형태라 node 가 PID 1 이 되어 docker stop 의 SIGTERM 을 직접 받는다(server.js 가 처리하고 종료한다).
CMD ["node", "server.js"]
