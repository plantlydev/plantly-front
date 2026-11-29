"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { RoleBadge, ROLE_LABELS, StatusBadge } from "@/components/AdminUserBadges";
import Pagination from "@/components/Pagination";
import { useSession } from "@/components/SessionProvider";
import {
  AlertCircleIcon,
  ChevronRightIcon,
  LockIcon,
  SearchIcon,
  SortIcon,
  UsersIcon,
  WarningIcon,
} from "@/components/icons";
import { ADMIN_USERS_BASE as BASE, listAdminUsers, rememberAdminUsersList } from "@/lib/admin";
import { ApiError } from "@/lib/api";
import { formatDate } from "@/lib/register";
import type { AdminUserSummary, PageResponse } from "@/types/api";

const PAGE_SIZE = 30;
const KEYWORD_MAX = 100;

// 표처럼 보이지만 <table> 이 아니다 — 행 전체가 상세로 가는 링크라 <tr> 대신 행마다 <Link> 하나를 격자로 그린다.
// 머리 줄과 행이 같은 열 정의를 써야 줄이 맞는다.
const COLUMNS = "sm:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)_92px_96px_104px_18px]";

/**
 * 관리자 회원 목록 — `GET /admin/users`(가입 최신순, 30명씩). 정본은 Claude Design **"플랜틀리 관리자 회원 목록"**.
 *
 * - **검색은 제출(엔터·검색 버튼)할 때만 한다.** 이 조회는 부를 때마다 감사 로그에 남아서(조회한 회원 id),
 *   입력할 때마다 부르면 기록이 쓸데없이 쌓인다. 검색칸 아래 안내 문구가 이걸 알린다.
 * - 조건은 주소에 싣는다(`?q=&page=`) — 상세에 갔다가 뒤로 오면 같은 검색·같은 장으로 돌아온다.
 *   검색칸은 입력 중인 값이라 주소(q)와 따로 들고, 주소가 바뀌면(뒤로 가기 등) 칸도 따라간다(AdminCompanies 와 같다).
 * - 서버는 이메일 또는 이름 부분일치(대소문자 무시)로 찾는다. 탈퇴 회원은 이메일·이름이 익명화돼 원래 값으로 안 걸린다.
 * - 조회 전용이다. 정지·권한 변경 API 는 없다.
 *
 * 권한: 화면은 `userRole` 로 관리자가 아니면 그리지 않지만, 실제로 막는 건 서버다(MEMBER 는 403).
 */
export default function AdminUsers() {
  const { user, loading } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const keyword = searchParams.get("q")?.trim() ?? "";

  const [users, setUsers] = useState<PageResponse<AdminUserSummary> | null>(null);
  const [error, setError] = useState(false);
  // 검색어 형식 오류(100자 초과 — 주소를 직접 고친 경우). 목록 오류와 달리 검색칸 아래에 띄운다.
  const [keywordError, setKeywordError] = useState("");
  const [reload, setReload] = useState(0);
  const [draftKeyword, setDraftKeyword] = useState(keyword);
  const [syncedKeyword, setSyncedKeyword] = useState(keyword);
  if (syncedKeyword !== keyword) {
    setSyncedKeyword(keyword);
    setDraftKeyword(keyword);
  }

  const isAdmin = user?.userRole === "ADMIN";

  useEffect(() => {
    if (!loading && !user) {
      const here = `${BASE}${searchParams.size ? `?${searchParams}` : ""}`;
      router.replace(`/login?next=${encodeURIComponent(here)}`);
    }
  }, [loading, user, router, searchParams]);

  // 상세의 "목록으로"가 이 검색·이 장으로 돌아오게 지금 주소를 기억해 둔다(lib/admin.ts 주석).
  useEffect(() => {
    if (isAdmin) rememberAdminUsersList(urlFor(keyword, page));
  }, [isAdmin, keyword, page]);

  // 다시 받는 동안에도 지금 목록을 지우지 않는다 — 페이지를 넘길 때 표가 스켈레톤으로 깜빡이지 않게.
  useEffect(() => {
    if (!isAdmin) return;
    const controller = new AbortController();
    listAdminUsers({ keyword: keyword || undefined, page, size: PAGE_SIZE }, controller.signal).then(
      (result) => {
        // 범위 밖 페이지(주소를 고쳤거나 오래된 링크) — 빈 페이지 대신 앞 장으로 간다.
        if (result.content.length === 0 && page > 1) {
          router.replace(urlFor(keyword, page - 1));
          return;
        }
        setUsers(result);
        setError(false);
        setKeywordError("");
      },
      (e) => {
        if (controller.signal.aborted) return;
        if (e instanceof ApiError && e.status === 400) {
          setKeywordError(e.message);
          setUsers(null);
          return;
        }
        setError(true);
      },
    );
    return () => controller.abort();
  }, [isAdmin, keyword, page, reload, router]);

  function go(next: { keyword?: string; page?: number }) {
    // 검색어가 바뀌면 1쪽부터. 페이지만 바뀔 때만 page 를 유지한다.
    router.push(urlFor(next.keyword ?? keyword, next.page ?? 1));
  }

  function retry() {
    setError(false);
    setUsers(null);
    setReload((n) => n + 1);
  }

  if (loading || !user) return <div className="px-4 py-16 sm:px-[30px]" aria-busy />;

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

  const total = users?.pageInfo.totalElement ?? 0;

  return (
    <div className="flex flex-col">
      <div className="border-b border-line-soft px-4 pt-[26px] pb-[22px] sm:px-[30px]">
        <p className="kick mb-[7px] text-brand-700">Admin · Members</p>
        <h1 className="text-[30px] leading-[1.1]">회원 관리</h1>

        <form
          className="mt-[18px] max-w-[720px]"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            go({ keyword: draftKeyword.trim() });
          }}
        >
          {/* 공개 검색(CompanySearchForm)과 같은 바 — 진한 테두리, 돋보기, 오른쪽 주 버튼 */}
          <div
            className={`blueprint flex items-center gap-3 bg-white px-3.5 py-[11px] pr-3 ${
              keywordError ? "border-danger" : "border-ink/50"
            }`}
          >
            <SearchIcon size={19} className="shrink-0 text-brand" />
            <label htmlFor="admin-user-keyword" className="sr-only">
              이메일 또는 이름
            </label>
            <input
              id="admin-user-keyword"
              className="srch"
              type="search"
              maxLength={KEYWORD_MAX}
              value={draftKeyword}
              onChange={(e) => setDraftKeyword(e.target.value)}
              placeholder="이메일 또는 이름 일부로 찾기"
              aria-invalid={keywordError ? true : undefined}
            />
            <button type="submit" className="btn btn-primary px-[22px]">
              검색
            </button>
          </div>
          {keywordError && (
            <p role="alert" className="mx-0.5 mt-2 flex items-center gap-1.5 text-[13px] text-danger">
              <AlertCircleIcon size={14} strokeWidth={1.8} className="shrink-0" />
              {keywordError}
            </p>
          )}
          <p className="mx-0.5 mt-2 text-[12px] text-ink/55">
            엔터나 검색 버튼을 누를 때 찾습니다. 대소문자는 구분하지 않으며, 회원 조회는 감사 기록에 남습니다.
          </p>
        </form>
      </div>

      <div className="px-4 pt-5 pb-10 sm:px-[30px]">
        {!keywordError && (
          <div className="flex flex-wrap items-baseline gap-2.5 pb-3">
            <h2 className="text-[20px]">
              {users === null && !error
                ? "회원 목록"
                : keyword
                  ? `‘${keyword}’ 검색 결과 ${total.toLocaleString()}명`
                  : `회원 ${total.toLocaleString()}명`}
            </h2>
            {keyword && (
              <button type="button" className="btn btn-ghost px-1.5 py-0.5 text-[13px]" onClick={() => go({ keyword: "" })}>
                검색 해제
              </button>
            )}
            {/* 정렬은 고를 수 없다(서버 고정). 무슨 순서인지만 적어 둔다. */}
            <span className="ml-auto hidden items-center gap-1.5 text-[12px] text-ink/50 sm:inline-flex">
              <SortIcon size={13} />
              가입 최신순
            </span>
          </div>
        )}

        {keywordError ? null : error ? (
          <div className="blueprint flex flex-col items-center gap-3 px-6 py-11 text-center">
            <WarningIcon size={28} className="text-brand-700" />
            <p className="font-heading text-[22px]">회원 목록을 불러오지 못했습니다</p>
            <p className="max-w-[420px] text-[13px] leading-[1.6] text-muted">
              일시적인 문제일 수 있습니다. 잠시 후 다시 시도해 주세요.
            </p>
            <button type="button" className="btn btn-primary mt-1" onClick={retry}>
              다시 시도
            </button>
          </div>
        ) : users === null ? (
          <RowsSkeleton />
        ) : total === 0 ? (
          <div className="blueprint flex flex-col items-center gap-2.5 border-dashed px-6 py-12 text-center">
            <UsersIcon size={30} className="text-brand-500" />
            <p className="font-heading text-[22px]">{keyword ? "검색 결과가 없습니다." : "회원이 없습니다."}</p>
            {keyword && (
              <>
                <p className="max-w-[420px] text-[13px] leading-[1.6] text-muted">
                  탈퇴한 회원은 이메일·이름이 지워져 원래 값으로 찾을 수 없습니다.
                </p>
                <button type="button" className="btn btn-secondary mt-1" onClick={() => go({ keyword: "" })}>
                  전체 회원 보기
                </button>
              </>
            )}
          </div>
        ) : (
          <>
            <div
              aria-hidden
              className={`hidden gap-4 border-b border-ink/16 px-4 py-2.5 font-heading text-[12px] tracking-[0.1em] text-ink/55 uppercase sm:grid ${COLUMNS}`}
            >
              <span>이메일</span>
              <span>이름</span>
              <span>권한</span>
              <span>상태</span>
              <span>가입일</span>
              <span />
            </div>
            <ul>
              {users.content.map((u) => (
                <li key={u.id}>
                  <UserRow user={u} />
                </li>
              ))}
            </ul>
            <div className="mt-[22px]">
              <Pagination page={page} totalPage={users.pageInfo.totalPage} onChange={(p) => go({ page: p })} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/**
 * 회원 한 줄. 넓은 화면은 6열 격자, 좁은 화면(≤640)은 두 줄
 * (1줄 이메일 … 상태 / 2줄 이름 · 권한 · 가입일). 탈퇴 회원은 글자를 흐리게 한다.
 */
function UserRow({ user }: { user: AdminUserSummary }) {
  const withdrawn = user.userStatus === "WITHDRAWN";
  return (
    <Link
      href={`/admin/users/${user.id}`}
      className={`group block border-b border-ink/7 px-4 py-[13px] text-[14px] no-underline transition-colors hover:bg-brand-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand ${
        withdrawn ? "text-ink/60" : "text-ink"
      }`}
    >
      <div className={`hidden items-center gap-4 sm:grid ${COLUMNS}`}>
        <span className="truncate">{user.email}</span>
        <span className="truncate">{user.name}</span>
        <span>
          <RoleBadge role={user.userRole} />
        </span>
        <span>
          <StatusBadge status={user.userStatus} />
        </span>
        <span className="font-heading text-[15px] tracking-[0.02em]">{formatDate(user.createdAt)}</span>
        <ChevronRightIcon
          size={16}
          className="text-ink/30 transition-transform group-hover:translate-x-0.5 group-hover:text-brand"
        />
      </div>

      <div className="flex flex-col gap-1 sm:hidden">
        <div className="flex items-center gap-2">
          <span className="min-w-0 flex-1 truncate">{user.email}</span>
          <StatusBadge status={user.userStatus} />
        </div>
        <div className="flex items-center gap-1.5 text-[12px] text-ink/60">
          <span className="truncate">{user.name}</span>
          <span aria-hidden>·</span>
          <span>{ROLE_LABELS[user.userRole]}</span>
          <span aria-hidden>·</span>
          <span className="font-heading text-[13px]">{formatDate(user.createdAt)}</span>
        </div>
      </div>
    </Link>
  );
}

/** 첫 로딩에만 쓰는 행 모양 자리표시 8줄. 다시 받을 때는 기존 행을 그대로 둔다. */
function RowsSkeleton() {
  return (
    <div className="border-t border-ink/16" aria-busy>
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className={`grid items-center gap-4 border-b border-ink/7 px-4 py-[15px] ${COLUMNS}`}>
          <span className="skel h-3 w-[70%]" />
          <span className="skel hidden h-3 w-1/2 sm:block" />
          <span className="skel hidden h-3 w-10 sm:block" />
          <span className="skel hidden h-3 w-[46px] sm:block" />
          <span className="skel hidden h-3 w-[72px] sm:block" />
          <span className="hidden sm:block" />
        </div>
      ))}
    </div>
  );
}

function urlFor(keyword: string, page: number) {
  const params = new URLSearchParams();
  if (keyword) params.set("q", keyword);
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `${BASE}?${qs}` : BASE;
}
