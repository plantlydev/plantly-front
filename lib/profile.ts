/**
 * 내 정보 수정(`PATCH /users/me`).
 *
 * 규칙 두 가지가 이 파일의 이유다.
 *
 * 1. **바꾼 필드만 보낸다.** 서버는 보낸 필드만 고친다(null·생략 = 그대로). 소셜 가입 이름은 제공자가 준
 *    값 그대로 저장돼 있어("John Smith"처럼) 수정 규칙에 안 맞을 수 있다 — 안 바꾼 이름까지 다시 보내면
 *    닉네임만 고쳐도 400 이 난다.
 * 2. **입력 검사는 화면이 한다.** 규칙이 셋뿐이라 폼 제약 API(`/meta/constraints`)로 받지 않고 여기에 적는다.
 *    서버가 같은 규칙으로 다시 검사하므로 둘이 어긋나도 데이터는 안 망가진다 — 저장이 400 으로 막히고
 *    서버 문구(`errors[]`)가 필드 옆에 뜬다. 서버 규칙: 백엔드 `UpdateProfileRequest`.
 *
 * 닉네임·휴대폰은 선택 항목이라 비우면 `""` 를 보내고, 서버는 그걸 "지우기"로 받는다. 이름은 필수라 비울 수 없다.
 */

import { api } from "@/lib/api";
import type { ProfileResponse, UpdateProfileRequest } from "@/types/api";

export type ProfileForm = { name: string; nickname: string; phone: string };
export type ProfileField = keyof ProfileForm;
export type ProfileErrors = Partial<Record<ProfileField, string>>;

const NAME_PATTERN = /^[a-zA-Z가-힣]+$/;
const PHONE_PATTERN = /^[0-9]{10,11}$/;

export function updateMyProfile(body: UpdateProfileRequest): Promise<ProfileResponse> {
  return api.patch<ProfileResponse>("/users/me", body);
}

/** 지금 저장된 값으로 폼을 채운다. 비어 있는(null) 항목은 빈 칸이다. */
export function formOf(user: ProfileResponse): ProfileForm {
  return { name: user.name, nickname: user.nickname ?? "", phone: user.phone ?? "" };
}

/**
 * 서버에 보낼 값으로 다듬는다. 앞뒤 공백은 떼고, 휴대폰은 하이픈·공백을 뺀다(010-1234-5678 도 받아 준다).
 * 서버는 다듬지 않으므로 여기서 다듬은 값이 저장된다.
 */
export function normalize(form: ProfileForm): ProfileForm {
  return {
    name: form.name.trim(),
    nickname: form.nickname.trim(),
    phone: form.phone.replace(/[\s-]/g, ""),
  };
}

/**
 * 바뀐 필드만 담은 요청 본문. 아무것도 안 바뀌었으면 빈 객체다(부르는 쪽이 저장을 막는다).
 * 비교는 다듬은 값끼리 한다 — 공백만 더한 건 바뀐 게 아니다.
 */
export function changedFields(original: ProfileForm, form: ProfileForm): UpdateProfileRequest {
  const before = normalize(original);
  const after = normalize(form);
  const body: UpdateProfileRequest = {};
  if (after.name !== before.name) body.name = after.name;
  if (after.nickname !== before.nickname) body.nickname = after.nickname;
  if (after.phone !== before.phone) body.phone = after.phone;
  return body;
}

/**
 * 보낼 필드만 검사한다. 안 바꾼 소셜 가입 이름이 규칙에 안 맞아도 막지 않는다(보내지 않으니까).
 * 글자 수는 코드 포인트로 센다 — 서버(자바 정규식의 `.`)와 같은 기준이다.
 */
export function validate(body: UpdateProfileRequest): ProfileErrors {
  const errors: ProfileErrors = {};
  if (body.name !== undefined) {
    const length = [...body.name].length;
    if (length === 0) errors.name = "이름은 비울 수 없습니다.";
    else if (length < 2 || length > 30) errors.name = "이름은 최소 2자 최대 30자입니다.";
    else if (!NAME_PATTERN.test(body.name)) errors.name = "이름은 한글 또는 영문만 입력 가능합니다.";
  }
  if (body.nickname !== undefined && body.nickname !== "") {
    const length = [...body.nickname].length;
    if (length < 2 || length > 15) errors.nickname = "닉네임은 2자 이상 15자 이하입니다.";
  }
  if (body.phone !== undefined && body.phone !== "" && !PHONE_PATTERN.test(body.phone)) {
    errors.phone = "휴대폰 번호는 숫자 10자리 또는 11자리입니다.";
  }
  return errors;
}
