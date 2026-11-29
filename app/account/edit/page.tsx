"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useSession } from "@/components/SessionProvider";
import { ErrorLine } from "@/components/register/parts";
import { ApiError } from "@/lib/api";
import {
  type ProfileErrors,
  type ProfileField,
  type ProfileForm,
  changedFields,
  formOf,
  updateMyProfile,
  validate,
} from "@/lib/profile";
import type { ProfileResponse } from "@/types/api";

const PATH = "/account/edit";

/**
 * 내 정보 수정. 이름·닉네임·휴대폰만 고친다(이메일은 로그인 수단이라 여기서 바꾸지 않는다).
 * 보내는 값과 검사 규칙은 lib/profile.ts 주석 — 바꾼 필드만 보내고, 입력 검사는 화면이 한다.
 */
export default function AccountEditPage() {
  const router = useRouter();
  const { user, loading } = useSession();

  useEffect(() => {
    if (!loading && !user) router.replace(`/login?next=${encodeURIComponent(PATH)}`);
  }, [loading, user, router]);

  if (loading || !user) {
    return <div className="px-4 py-16 text-center text-sm text-muted sm:px-[30px]">불러오는 중…</div>;
  }

  // 폼은 세션 값이 온 뒤에 그린다 — 처음 채운 값(original)이 곧 "바뀌었는지"의 기준이다.
  return <EditForm user={user} />;
}

function EditForm({ user }: { user: ProfileResponse }) {
  const router = useRouter();
  const { refresh } = useSession();
  const [original] = useState<ProfileForm>(() => formOf(user));
  const [form, setForm] = useState<ProfileForm>(original);
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const body = changedFields(original, form);
  const changed = Object.keys(body).length > 0;

  function update(field: ProfileField, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    // 고친 칸의 오류는 지운다 — 다시 검사는 저장할 때 한다.
    setErrors((prev) => ({ ...prev, [field]: undefined }));
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!changed || submitting) return;

    const found = validate(body);
    setErrors(found);
    setError("");
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    try {
      await updateMyProfile(body);
      // 헤더 이름 등 세션을 쓰는 화면이 새 값을 보도록 다시 읽는다.
      await refresh();
      router.push("/account");
    } catch (e) {
      if (e instanceof ApiError && e.isUnauthorized) {
        router.replace(`/login?next=${encodeURIComponent(PATH)}`);
        return;
      }
      if (e instanceof ApiError && e.errors.length > 0) {
        // 화면 검사와 서버 규칙이 어긋났을 때의 안전망 — 서버 문구를 해당 칸에 띄운다.
        const fromServer: ProfileErrors = {};
        for (const v of e.errors) {
          if (v.field === "name" || v.field === "nickname" || v.field === "phone") {
            fromServer[v.field] ??= v.message;
          }
        }
        setErrors(fromServer);
        if (Object.keys(fromServer).length === 0) setError(e.message);
      } else {
        setError(e instanceof ApiError ? e.message : "저장하지 못했습니다. 잠시 후 다시 시도해 주세요.");
      }
      setSubmitting(false);
    }
  }

  return (
    <div className="px-4 py-12 sm:px-[30px]">
      <div className="mx-auto w-full max-w-[460px]">
        <h1 className="text-[26px] leading-tight">내 정보 수정</h1>
        <p className="mt-2 text-[13px] text-muted">
          이메일은 로그인 수단이라 바꿀 수 없습니다. 닉네임·휴대폰 번호는 비워 두면 지워집니다.
        </p>

        <form onSubmit={onSubmit} noValidate className="mt-6 flex flex-col gap-5">
          <Field
            id="name"
            label="이름"
            value={form.name}
            error={errors.name}
            placeholder="한글 또는 영문 2~30자"
            autoComplete="name"
            onChange={(v) => update("name", v)}
          />
          <Field
            id="nickname"
            label="닉네임 (선택)"
            value={form.nickname}
            error={errors.nickname}
            placeholder="2~15자"
            autoComplete="nickname"
            onChange={(v) => update("nickname", v)}
          />
          <Field
            id="phone"
            label="휴대폰 번호 (선택)"
            value={form.phone}
            error={errors.phone}
            placeholder="숫자 10~11자리"
            autoComplete="tel"
            inputMode="tel"
            onChange={(v) => update("phone", v)}
          />

          {error && (
            <p role="alert" className="text-[13px] text-red-600">
              {error}
            </p>
          )}

          <div className="flex gap-2">
            <Link href="/account" className="btn btn-secondary h-[42px] flex-1 justify-center">
              취소
            </Link>
            <button type="submit" className="btn btn-primary h-[42px] flex-1 justify-center" disabled={!changed || submitting}>
              {submitting ? "저장 중…" : "저장"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({
  id,
  label,
  value,
  error,
  placeholder,
  autoComplete,
  inputMode,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  error?: string;
  placeholder: string;
  autoComplete: string;
  inputMode?: "tel";
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-heading text-[11px] tracking-[0.08em] text-faint">
        {label}
      </label>
      <input
        id={id}
        className={`field ${error ? "err" : ""}`}
        value={value}
        placeholder={placeholder}
        autoComplete={autoComplete}
        inputMode={inputMode}
        aria-invalid={error ? true : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
      <ErrorLine message={error} />
    </div>
  );
}
