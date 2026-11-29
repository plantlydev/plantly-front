import { ShieldIcon } from "@/components/icons";
import type { UserRole, UserStatus } from "@/types/api";

/**
 * 관리자 회원 화면(목록·상세)이 같이 쓰는 권한·상태 표시. 정본은 Claude Design "플랜틀리 관리자 회원 목록/상세".
 *
 * 상태: 정상 = 파란 점 / 정지 = 주황 배지(warn) / 탈퇴 = 회색 배지. 정지와 탈퇴는 배지 모양으로 눈에 띄게 하고,
 * 대부분인 정상은 점 하나로 조용히 둔다.
 */

export const STATUS_LABELS: Record<UserStatus, string> = {
  ACTIVE: "정상",
  SUSPENDED: "정지",
  WITHDRAWN: "탈퇴",
};

export const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: "관리자",
  MEMBER: "회원",
};

/** `soft` 는 상세 화면 머리처럼 "정상"도 배지로 세울 때 쓴다(목록에서는 점만). */
export function StatusBadge({ status, soft = false }: { status: UserStatus; soft?: boolean }) {
  if (status === "SUSPENDED") {
    return (
      <span className="inline-flex items-center rounded-md border border-warn-line bg-warn-soft px-2 py-0.5 text-[13px] font-medium whitespace-nowrap text-warn-ink">
        {STATUS_LABELS.SUSPENDED}
      </span>
    );
  }
  if (status === "WITHDRAWN") {
    return (
      <span className="inline-flex items-center rounded-md border border-ink/12 bg-ink/5 px-2 py-0.5 text-[13px] font-medium whitespace-nowrap text-ink/60">
        {STATUS_LABELS.WITHDRAWN}
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[13px] font-medium whitespace-nowrap ${
        soft ? "rounded-md bg-brand-100 px-2 py-0.5 text-brand-700" : ""
      }`}
    >
      <span aria-hidden className="size-[7px] rounded-full bg-brand" />
      {STATUS_LABELS.ACTIVE}
    </span>
  );
}

/** 관리자만 남색 알약으로 세운다. 회원은 글자만(목록 대부분이 회원이라 배지로 채우면 시끄럽다). */
export function RoleBadge({ role }: { role: UserRole }) {
  if (role === "ADMIN") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-brand-900 py-0.5 pr-2 pl-1.5 text-[12px] font-medium whitespace-nowrap text-white">
        <ShieldIcon size={11} strokeWidth={2} className="text-brand-300" />
        {ROLE_LABELS.ADMIN}
      </span>
    );
  }
  return <span className="text-[13px] whitespace-nowrap text-ink/60">{ROLE_LABELS.MEMBER}</span>;
}
