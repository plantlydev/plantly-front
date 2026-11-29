"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useEffect, useState, useSyncExternalStore } from "react";
import { RoleBadge, StatusBadge } from "@/components/AdminUserBadges";
import { useSession } from "@/components/SessionProvider";
import { ChevronLeftIcon, LockIcon, UserXIcon, WarningIcon } from "@/components/icons";
import { ADMIN_USERS_BASE, getAdminUser, lastAdminUsersList } from "@/lib/admin";
import { ApiError } from "@/lib/api";
import type { AdminUserDetail, SignupMethod } from "@/types/api";

const SIGNUP_LABELS: Record<SignupMethod, string> = {
  NAVER: "네이버",
  GOOGLE: "구글",
  EMAIL: "자체 가입",
};

type Row = { label: string; value: string | null; numeric?: boolean; empty?: string };

type State =
  | { kind: "loading" }
  | { kind: "loaded"; user: AdminUserDetail }
  | { kind: "missing" }
  | { kind: "failed"; message: string };

/**
 * 관리자 회원 상세 — `GET /admin/users/{id}`. 정본은 Claude Design **"플랜틀리 관리자 회원 상세"**.
 *
 * - **조회 전용.** 정지·권한 변경 API 가 없어(권한 대장 수기 관리) 버튼을 두지 않고, 그 사실을 하단에 적는다.
 * - 회원이 소유한 회사는 넣지 않는다(사용자 결정 — 네비게이션 "내 기업"으로 본다).
 * - 이 조회는 감사 로그에 남는다. 그래서 오류 화면에 **다시 시도 버튼을 두지 않는다** — 반복 요청을 만들지 않으려는 것.
 * - "목록으로"·빵부스러기는 목록이 마지막으로 보인 주소(검색어·페이지)로 간다(lib/admin.ts `lastAdminUsersList`).
 * - 날짜는 서버 LocalDateTime 문자열을 그대로 잘라 `YYYY-MM-DD HH:mm` 으로 보인다(시간대 변환을 하지 않는다).
 */
export default function AdminUserDetailPage({ params }: PageProps<"/admin/users/[id]">) {
  const { id } = use(params);
  const userId = Number(id);
  const valid = Number.isInteger(userId) && userId > 0;

  const { user: viewer, loading } = useSession();
  const router = useRouter();
  const isAdmin = viewer?.userRole === "ADMIN";

  const [fetched, setFetched] = useState<State>({ kind: "loading" });
  // 정수가 아닌 주소는 요청하지 않고 바로 "없는 회원"이다 — 조회마다 감사 로그가 남는다.
  const state: State = valid ? fetched : { kind: "missing" };
  // sessionStorage 는 브라우저에만 있다. 서버 렌더에서는 기본 목록 주소를 쓰고, 브라우저에서 기억한 주소로 바꾼다.
  const listHref = useSyncExternalStore(noSubscribe, lastAdminUsersList, () => ADMIN_USERS_BASE);

  const here = `/admin/users/${id}`;
  useEffect(() => {
    if (!loading && !viewer) router.replace(`/login?next=${encodeURIComponent(here)}`);
  }, [loading, viewer, router, here]);

  useEffect(() => {
    if (!isAdmin || !valid) return;
    const controller = new AbortController();
    getAdminUser(userId, controller.signal).then(
      (user) => setFetched({ kind: "loaded", user }),
      (e) => {
        if (controller.signal.aborted) return;
        if (e instanceof ApiError && e.isNotFound) setFetched({ kind: "missing" });
        else
          setFetched({
            kind: "failed",
            message: e instanceof ApiError ? e.message : "일시적인 문제일 수 있습니다. 잠시 후 다시 새로고침해 주세요.",
          });
      },
    );
    return () => controller.abort();
  }, [isAdmin, valid, userId]);

  if (loading || !viewer) return <div className="px-4 py-16 sm:px-[30px]" aria-busy />;

  if (!isAdmin) {
    return (
      <div className="px-4 py-14 sm:px-[30px]">
        <div className="blueprint mx-auto flex max-w-[520px] flex-col items-center gap-3 px-6 py-11 text-center">
          <LockIcon size={28} className="text-brand-700" />
          <p className="font-heading text-[22px]">관리자만 볼 수 있는 화면입니다.</p>
        </div>
      </div>
    );
  }

  const user = state.kind === "loaded" ? state.user : null;
  const withdrawn = user?.userStatus === "WITHDRAWN";

  return (
    <div className="flex flex-col">
      <div className="border-b border-line-soft px-4 py-[22px] sm:px-[30px]">
        <nav aria-label="위치" className="mb-2.5 flex items-center gap-1.5 text-[13px] text-ink/55">
          <Link href={listHref} className="text-ink/60 no-underline hover:text-brand">
            회원 관리
          </Link>
          <span aria-hidden>/</span>
          <span className="text-ink">{user ? user.name : state.kind === "loading" ? "…" : `#${id}`}</span>
        </nav>

        {state.kind === "loading" ? (
          <div className="flex flex-col gap-2.5 py-1" aria-busy>
            <span className="skel h-[26px] w-[180px]" />
            <span className="skel h-3 w-[240px]" />
          </div>
        ) : user ? (
          <>
            <p className="kick mb-[7px] text-brand-700">
              Member <span className="font-heading text-[13px] tracking-[0.02em]">#{user.id}</span>
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className={`text-[30px] leading-[1.1] ${withdrawn ? "text-ink/60" : ""}`}>{user.name}</h1>
              <StatusBadge status={user.userStatus} soft />
              {user.userRole === "ADMIN" && <RoleBadge role="ADMIN" />}
            </div>
            <p className="mt-1.5 text-[14px] [overflow-wrap:anywhere] text-ink/60">{user.email}</p>
          </>
        ) : (
          <p className="kick text-brand-700">Member</p>
        )}
      </div>

      <div className="flex flex-col gap-[18px] px-4 pt-[22px] pb-10 sm:px-[30px]">
        {state.kind === "loading" ? (
          <div className="grid items-start gap-[18px] lg:grid-cols-2">
            {Array.from({ length: 2 }, (_, i) => (
              <div key={i} className="rounded-xl border border-dashed border-ink/12 bg-white">
                <div className="border-b border-dashed border-ink/10 px-[18px] py-3.5">
                  <span className="skel h-3.5 w-20" />
                </div>
                <div className="flex flex-col gap-4 px-[18px] py-3.5">
                  <span className="skel h-[11px] w-[70%]" />
                  <span className="skel h-[11px] w-[55%]" />
                  <span className="skel h-[11px] w-[62%]" />
                  <span className="skel h-[11px] w-[40%]" />
                </div>
              </div>
            ))}
          </div>
        ) : user ? (
          <div className="grid items-start gap-[18px] lg:grid-cols-2">
            <InfoSection
              title="계정 정보"
              rows={[
                { label: "회원 ID", value: String(user.id), numeric: true },
                { label: "이메일", value: user.email },
                { label: "이름", value: user.name },
                { label: "닉네임", value: user.nickname },
                { label: "휴대폰", value: user.phone },
              ]}
            />
            <InfoSection
              title="가입 · 이력"
              rows={[
                {
                  label: "가입 경로",
                  value: user.signupMethod && SIGNUP_LABELS[user.signupMethod],
                  empty: "알 수 없음(탈퇴)",
                },
                { label: "가입일", value: dateTime(user.createdAt), numeric: true },
                { label: "최근 수정", value: dateTime(user.updatedAt), numeric: true },
                // 탈퇴일은 탈퇴 회원에게만 있는 줄이다 — 다른 회원에게 "없음" 줄을 세우지 않는다.
                ...(user.deletedAt ? [{ label: "탈퇴일", value: dateTime(user.deletedAt), numeric: true }] : []),
              ]}
            />
          </div>
        ) : state.kind === "loaded" ? null : state.kind === "missing" ? (
          <div className="blueprint flex flex-col items-center gap-2.5 border-dashed px-6 py-12 text-center">
            <UserXIcon size={30} className="text-brand-500" />
            <p className="font-heading text-[22px]">존재하지 않는 회원입니다.</p>
          </div>
        ) : (
          <div className="blueprint flex flex-col items-center gap-2.5 px-6 py-11 text-center">
            <WarningIcon size={28} className="text-brand-700" />
            <p className="font-heading text-[22px]">회원 정보를 불러오지 못했습니다</p>
            <p className="max-w-[420px] text-[13px] leading-[1.6] text-muted">{state.message}</p>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1.5">
          <Link href={listHref} className="btn btn-secondary">
            <ChevronLeftIcon size={14} strokeWidth={1.6} />
            목록으로
          </Link>
          {user && (
            <span className="text-[12px] text-ink/55">
              조회 전용 화면입니다. 정지·권한 변경은 이 화면에서 하지 않습니다.
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

/** 흰 판 하나: 제목 줄 + 라벨/값 2열(좁은 화면은 라벨 위·값 아래). 값이 비면 흐린 글자로 "없음". */
function InfoSection({ title, rows }: { title: string; rows: Row[] }) {
  return (
    <section className="rounded-xl border border-ink/12 bg-white">
      <h2 className="border-b border-ink/9 px-3.5 py-3 text-[16px] sm:px-[18px] sm:py-[13px]">{title}</h2>
      <dl className="grid grid-cols-1 sm:grid-cols-[148px_minmax(0,1fr)]">
        {rows.map((row, i) => {
          const last = i === rows.length - 1;
          const line = last ? "" : "sm:border-b sm:border-ink/6";
          return (
            <div key={row.label} className="contents">
              <dt className={`px-3.5 pt-2.5 text-[12px] text-ink/58 sm:px-[18px] sm:py-3 sm:text-[13px] ${line}`}>
                {row.label}
              </dt>
              <dd
                className={`px-3.5 pt-0.5 pb-2.5 text-[14px] leading-[1.5] [overflow-wrap:anywhere] sm:px-[18px] sm:py-3 ${line} ${
                  last ? "" : "border-b border-ink/6"
                } ${row.value ? "text-ink" : "text-ink/45"} ${
                  row.value && row.numeric ? "font-heading text-[16px] tracking-[0.02em]" : ""
                }`}
              >
                {row.value ?? row.empty ?? "없음"}
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}

/** "2026-11-08T10:15:30.123" → "2026-11-08 10:15". 서버 시간(KST) 문자열을 그대로 자른다. */
function dateTime(value: string | null) {
  return value ? value.slice(0, 16).replace("T", " ") : null;
}

// 기억한 목록 주소는 다른 탭이 바꿔도 이 화면에서 따라갈 필요가 없다 — 구독하지 않는다.
function noSubscribe() {
  return () => {};
}
