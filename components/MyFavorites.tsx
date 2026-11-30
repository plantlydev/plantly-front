"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import CompanyCard from "@/components/CompanyCard";
import { ListError, ToastView, useToast } from "@/components/ManageListParts";
import Pagination from "@/components/Pagination";
import { CompanyPlaceholder } from "@/components/Placeholders";
import { useSession } from "@/components/SessionProvider";
import { BookmarkIcon, SearchIcon } from "@/components/icons";
import { getMyFavorites } from "@/lib/companies";
import type { CompanySummary, PageResponse } from "@/types/api";

const PAGE_SIZE = 24;
const BASE = "/companies/favorites";

/**
 * 내 즐겨찾기 목록 — `GET /companies/favorites`(담은 최신순). 정본은 Claude Design 의 **"플랜틀리 즐겨찾기 목록"**.
 * 머리·빈 상태·오류는 내 기업 목록(`MyCompanies`)과 같은 어휘이고, 카드는 공개 검색과 같은 `CompanyCard` 다.
 *
 * **목록에서 즐겨찾기를 해제해도 카드는 그 자리에 남는다**(아이콘만 빈다). 다음에 목록을 받을 때 빠진다.
 * 카드의 토글(`LikeFavorite`)은 낙관적 반영과 되돌림을 자기 안에서 끝내고 부모에 알리지 않는다 — 그래서
 * 실수로 누른 해제를 다시 눌러 되돌릴 수 있고, 페이지 중간 카드가 빠져 다음 장 카드가 밀려 올라오지도 않는다.
 * 화면 머리의 안내 한 줄이 이 동작을 먼저 알려 준다.
 *
 * 비공개·삭제된 회사는 서버가 걸러 준다. 페이지는 주소(`?page=`)에 싣는다 — 상세에 갔다가 뒤로 오면 보던 장으로 돌아온다.
 */
export default function MyFavorites() {
  const { user, loading } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  const [favorites, setFavorites] = useState<PageResponse<CompanySummary> | null>(null);
  const [error, setError] = useState(false);
  // 다시 받기 신호. 값 자체는 의미 없고 바뀌는 것만 본다.
  const [reload, setReload] = useState(0);
  const [toast, setToast] = useToast();

  useEffect(() => {
    if (!loading && !user) {
      const here = page === 1 ? BASE : `${BASE}?page=${page}`;
      router.replace(`/login?next=${encodeURIComponent(here)}`);
    }
  }, [loading, user, router, page]);

  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    getMyFavorites(page, PAGE_SIZE, controller.signal).then(
      (result) => {
        // 범위 밖 페이지(다른 곳에서 해제해 장 수가 줄었다 등) — 빈 페이지 대신 앞 장으로 간다.
        if (result.content.length === 0 && page > 1) {
          router.replace(page - 1 === 1 ? BASE : `${BASE}?page=${page - 1}`);
          return;
        }
        setFavorites(result);
        setError(false);
      },
      () => !controller.signal.aborted && setError(true),
    );
    return () => controller.abort();
  }, [user, page, reload, router]);

  function goPage(next: number) {
    router.push(next === 1 ? BASE : `${BASE}?page=${next}`);
  }

  function retry() {
    setError(false);
    setFavorites(null);
    setReload((n) => n + 1);
  }

  // 이 화면은 로그인한 사람만 오므로 "로그인 필요" 실패는 곧 세션 만료다.
  function onCardError(message: string, needsLogin: boolean) {
    setToast({ message: needsLogin ? "로그인이 만료되었습니다. 다시 로그인해 주세요." : message, ok: false });
  }

  if (loading || !user) return <div className="px-4 py-16 sm:px-[30px]" aria-busy />;

  const ready = favorites !== null && !error;
  const total = favorites?.pageInfo.totalElement ?? 0;

  return (
    <div className="flex flex-col">
      <div className="border-b border-line-soft px-4 pt-[26px] pb-[22px] sm:px-[30px]">
        <p className="kick mb-[7px] text-brand-700">Favorites</p>
        <div className="flex flex-col items-start gap-1 sm:flex-row sm:flex-wrap sm:items-end sm:gap-3.5">
          <div className="flex items-baseline gap-2.5">
            <h1 className="text-[30px] leading-[1.1]">즐겨찾기</h1>
            {ready && <span className="font-heading text-xl text-brand-700">{total.toLocaleString()}개</span>}
          </div>
          <p className="mb-[3px] text-[13px] leading-[1.55] text-muted">
            담은 최신순으로 보여 줍니다. 해제한 기업은 목록을 다시 불러올 때 빠집니다.
          </p>
        </div>
      </div>

      <div className="px-4 pt-[22px] pb-10 sm:px-[30px]">
        {error ? (
          <ListError title="즐겨찾기 목록을 불러오지 못했습니다" onRetry={retry} />
        ) : favorites === null ? (
          <Grid>
            {Array.from({ length: 6 }, (_, i) => (
              <CompanyPlaceholder key={i} label="불러오는 중" />
            ))}
          </Grid>
        ) : total === 0 ? (
          <div className="blueprint flex flex-col items-center gap-3 border-dashed px-6 py-14 text-center">
            <div className="mb-1 grid size-16 place-items-center rounded-xl border border-brand-300 bg-white">
              <BookmarkIcon size={30} className="text-brand-500" />
            </div>
            <p className="font-heading text-2xl">아직 즐겨찾기한 기업이 없습니다.</p>
            <p className="max-w-[400px] text-sm leading-[1.65] text-muted">
              기업 카드의 즐겨찾기 버튼을 누르면 이곳에 모입니다.
            </p>
            <Link href="/companies" className="btn btn-primary mt-1.5 px-[22px]">
              <SearchIcon size={15} strokeWidth={1.6} />
              기업 찾기
            </Link>
          </div>
        ) : (
          <>
            <Grid>
              {favorites.content.map((company) => (
                <CompanyCard key={company.id} company={company} onError={onCardError} />
              ))}
            </Grid>
            <div className="mt-[26px]">
              <Pagination page={page} totalPage={favorites.pageInfo.totalPage} onChange={goPage} />
            </div>
          </>
        )}
      </div>

      <ToastView toast={toast} />
    </div>
  );
}

// 공개 검색(CompanyList)과 같은 격자 — 같은 카드가 같은 간격으로 놓인다.
function Grid({ children }: { children: React.ReactNode }) {
  return <div className="grid items-start gap-[18px] sm:grid-cols-2 lg:grid-cols-3">{children}</div>;
}
