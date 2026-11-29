/**
 * 백엔드 DTO 대응 타입. 백엔드가 정본이고 이 파일은 사본이다 —
 * 응답이 예상과 다르면 여기를 고치기 전에 ../plantly 의 record 를 먼저 확인한다.
 */

// ===== 공통 봉투 =====

/** 모든 API 응답의 겉포장. null 필드는 JSON 에서 아예 빠진다(@JsonInclude NON_NULL). */
export type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data?: T;
  /**
   * 실패 응답의 분기용 식별자. 백엔드 `ErrorCode` enum 의 **상수 이름 그대로**다
   * (`VERIFICATION_EXPIRED`, `BUSINESS_NUMBER_TAKEN` …). 사람이 읽는 문구는 `error` 이고,
   * 화면은 문구가 아니라 이 값으로 갈래를 나눈다 — 문구는 다듬어질 수 있다.
   */
  code?: string;
  error?: string;
  /** Bean Validation 실패에만 실린다. 폼 순서(DTO 선언 순서)로 정렬돼 있어 첫 원소가 곧 스크롤 대상이다 */
  errors?: ValidationError[];
};

/** 검증 위반 1건. field 는 요청 본문의 경로 그대로다(`detailAddress`, `contacts[0].phone`) */
export type ValidationError = {
  field?: string;
  message: string;
};

/** page 는 1-based. 요청도 ?page=1 이 첫 페이지다. */
export type PageInfo = {
  pageNumber: number;
  size: number;
  totalElement: number;
  totalPage: number;
};

export type PageResponse<T> = {
  content: T[];
  pageInfo: PageInfo;
};

export type IdResponse = { id: number };

// ===== enum (백엔드 enum 이름 그대로 문자열로 내려온다) =====

export type CompanyVisibility = "PUBLIC" | "PRIVATE";
export type RegistrationSource = "USER" | "ADMIN";
export type TrlLevel = "PROTOTYPE" | "MASS_PRODUCTION" | "GLOBAL_STANDARD";
export type PricingType = "FIXED" | "CONSULTATION" | "PROJECT_BASED";
export type ImageType = "DETAIL" | "PROJECT";
/** ETC 는 "기타" 앵커 한 건뿐이다 — 고르면 인증명을 직접 적어 보낸다(customName) */
export type CertificationType = "MANAGEMENT_SYSTEM" | "INDUSTRY_SPECIFIC" | "MARKET_ACCESS" | "ETC";
/** NATION(전국)·REGION_GROUP(수도권 같은 권역)은 법정동에 대응 행이 없는 합성 단계다 */
export type RegionLevel = "NATION" | "REGION_GROUP" | "SIDO" | "SIGUNGU";
export type Continent =
  | "ASIA" | "EUROPE" | "AFRICA" | "NORTH_AMERICA" | "SOUTH_AMERICA" | "OCEANIA" | "ANTARCTICA";
export type UserStatus = "ACTIVE" | "SUSPENDED" | "WITHDRAWN";
export type UserRole = "ADMIN" | "MEMBER";

// ===== 인증 =====

export type LoginRequest = {
  email: string;
  /** 최소 10자, 특수문자 1개 이상 (백엔드 @Pattern) */
  password: string;
  // remember 는 보내지 않는다. 백엔드가 remember-me 를 꺼서 받기만 하고 무시하며(boolean 기본값 false),
  // 로그인 유지는 세션 유휴 만료(1일)가 맡는다.
};

export type LoginResponse = {
  id: number;
  email: string;
  name: string;
  userStatus: UserStatus;
};

export type ProfileResponse = {
  email: string;
  name: string;
  /** 소셜 가입자는 닉네임을 정하지 않아 null 이다 */
  nickname: string | null;
  /** 소셜 가입자는 null 이다(네이버·Google 모두 휴대폰을 받지 않는다) */
  phone: string | null;
  userStatus: UserStatus;
  /** 관리자 메뉴를 보일지 정하는 근거. 접근 제어 자체는 서버가 한다(관리자 API 는 MEMBER 에게 403) */
  userRole: UserRole;
  createdAt: string; // ISO-8601 LocalDateTime
};

/**
 * 내 정보 수정 요청(`PATCH /users/me`). 보낸 필드만 고친다 — 생략 = 그대로.
 * 닉네임·휴대폰은 `""` 를 보내면 비운다. 이름은 필수라 `""` 는 400 이다.
 */
export type UpdateProfileRequest = {
  name?: string;
  nickname?: string;
  phone?: string;
};

// ===== 소셜 가입 =====

export type SocialProvider = "NAVER" | "GOOGLE";

/** 가입 동의 항목. 상수 이름이 계약이다 — 받은 type 을 그대로 agreements 에 담아 돌려보낸다 */
export type ConsentType = "AGE_OVER_14" | "TERMS_OF_SERVICE" | "PRIVACY_COLLECTION" | "MARKETING";

export type ConsentTerm = {
  type: ConsentType;
  /** 필수 항목에 모두 동의해야 가입된다 */
  required: boolean;
  /** 현재 약관 버전(동의 기록에 남는다) */
  version: string;
};

/** GET /auth/social/pending — 세션에 가입 대기 정보가 있을 때만 200, 없거나 만료면 401 SIGNUP_SESSION_EXPIRED */
export type PendingSocialSignup = {
  provider: SocialProvider;
  email: string;
  /** null 이면 제공자가 이름을 주지 않았다 — 가입 화면에서 입력받는다 */
  name: string | null;
  /** 배열 순서가 화면 표시 순서다 */
  consents: ConsentTerm[];
};

export type SocialSignupRequest = {
  agreements: ConsentType[];
  /** pending.name 이 null 일 때만 보낸다(2~30자, 한글·영문) */
  name?: string;
};

export type SocialSignupResponse = {
  /** 가입 뒤 브라우저를 이동시킬 재인가 주소. 가입 API 는 로그인시키지 않는다 */
  loginUrl: string;
};

// ===== 회원 탈퇴 =====

/** GET /users/me/withdrawal — 탈퇴 확인 화면에 보여 줄 것 */
export type WithdrawalPreview = {
  /** 함께 삭제될 등록 기업 수(이미 삭제한 기업은 세지 않는다) */
  ownedCompanyCount: number;
  /** 함께 삭제될 임시저장 초안 수 */
  draftCount: number;
  /** 본인 확인에 쓸 소셜 제공자 */
  provider: SocialProvider;
};

/** POST /users/me/withdrawal — 탈퇴는 아직 안 됐다. 이 주소로 페이지째 이동해 본인 확인을 마치면 그때 탈퇴된다 */
export type WithdrawalStartResponse = {
  reauthUrl: string;
};

// ===== 회사 카드(목록/검색 결과 1건) =====

export type CompanySummary = {
  id: number;
  companyName: string;
  introTitle: string | null;
  logoUrl: string | null;
  /**
   * 카드 커버 사진. 로고와 다른 자리다 — 로고는 정사각 배지, 커버는 카드 배경에 깔리는 와이드 사진.
   * 스포트라이트(거의 정사각)와 추천 카드(가로로 긴 띠)가 같은 이미지를 다른 비율로 자른다(object-cover).
   */
  coverImageUrl: string | null;
  /** 스포트라이트 카드 배경색 (#RRGGBB). 없으면 기본 남색으로 떨어진다 */
  brandColor: string | null;
  /** 카드에는 도로명 주소만 내려온다(상세 주소·지번 제외) */
  address: string | null;
  /** 관리자 검수 배지 */
  verified: boolean;
  featured: boolean;
  spotlight: boolean;
  categoryNames: string[];
  tagNames: string[];
  industryNames: string[];
  /** 로그인 뷰어 기준. 익명이면 항상 false. 내 기업 목록에서는 채워지지 않으므로(항상 false) 쓰지 않는다 */
  likedByMe: boolean;
  favoritedByMe: boolean;
  /*
   * 아래 넷은 **내 기업 목록(`/companies/my`)에만** 실린다. 다른 경로에서는 키 자체가 없다.
   */
  visibility?: CompanyVisibility;
  /** 국세청 사업자 확인. 위의 verified(에디터 선정 배지)와 다른 축이다 */
  businessVerified?: boolean;
  createdAt?: string;
  /** 회사 기본 정보의 마지막 수정. 컬렉션(태그·이미지 등)만 바꾼 수정은 반영되지 않는다 */
  updatedAt?: string;
};

/**
 * GET /api/v1/companies/drafts — 내 임시저장 초안 한 줄(최근 저장순, 페이징 없음).
 * 고르는 화면용이라 폼 전체는 없다. 이어 쓸 때는 businessNumber 로 단건 조회한다.
 */
export type CompanyDraftSummary = {
  /** 하이픈 없는 숫자 10자리 */
  businessNumber: string;
  /** 초안에 적어 둔 회사명. 아직 안 썼으면 null */
  companyName: string | null;
  updatedAt: string;
};

/**
 * GET /api/v1/companies/showcase — 메인 화면 노출 영역.
 *
 * 페이지가 아니라 **자리 수만큼의 고정 리스트**라 `pageInfo` 가 없다. 몇 칸인지는 서버 설정이므로
 * 프론트가 개수를 가정하지 않는다 — 받은 만큼 그린다.
 *
 * 레일끼리 같은 회사가 함께 나올 수 있다(관리자 고정 + 추천, 또는 고정된 기업이 최근 등록에도).
 * 각 영역이 독립적으로 의미를 갖는 노출이라 의도된 동작이고, **프론트에서 중복을 제거하지 않는다.**
 */
export type CompanyShowcaseResponse = {
  spotlight: CompanySummary[];
  featured: CompanySummary[];
  /**
   * 최근 등록 기업. 메인 기본 상태의 기업 격자가 이걸 쓴다.
   *
   * 목록 API(`GET /companies`)로 대신하면 안 된다. 그쪽 기본 정렬은 `spotlight → featured → 최신`인데,
   * 이건 편의를 위한 기본값이 아니라 **"어떤 검색어·패싯에도 관리자가 고정·추천한 기업을 상위로"라는 운영 규칙**이다.
   * 메인 상단은 이미 스포트라이트·추천 레일이 그 노출을 끝낸 자리라, 같은 정렬을 바로 아래에 한 번 더
   * 적용하면 방금 배너로 본 기업이 격자 첫 줄에 같은 순서로 다시 나온다. 그래서 지면을 나눴다.
   *
   * 뒤집어 말하면 **검색어나 패싯이 걸린 순간에는 목록 API 를 써야 한다** — 그때는 고정·추천 상위 노출이
   * 다시 적용되는 게 맞다. 정렬 규칙이 두 지면에서 다른 건 실수가 아니라 설계다.
   *
   * 자리 밖에 기업이 더 있는지는 내려오지 않는다(공개 기업 전체를 세야 하는 값이라 뺐다).
   */
  latest: CompanySummary[];
};

/**
 * GET /api/v1/companies/stats — 메인 현황 지표.
 *
 * 개수만 필요한 화면이 목록 API 를 빌려 쓰지 않게 하려고 만든 전용 엔드포인트다. 예전에는 회사 수를
 * 목록 API 에 `size=1` 로 물어 `pageInfo.totalElement` 만 빼 썼고(카드 1건을 만들어 버렸다),
 * 인증 수는 선택지 목록 전체를 받아 길이만 셌다.
 *
 * 각 숫자는 대응하는 공개 목록과 **같은 기준**으로 서버가 센다 — 현황이 "업종 24"인데 드롭다운에
 * 20개만 있으면 안 되기 때문이다. 그러니 이 값을 화면에서 다시 계산하지 않는다.
 */
export type CompanyStatsResponse = {
  /** 공개 노출 중인 기업 수(비공개·삭제 제외) */
  companyCount: number;
  /** 공개 카테고리 트리의 **전체 노드 수**(대+중+소). 대분류 개수가 아니다 */
  categoryCount: number;
  industryCount: number;
  certificationCount: number;
};

/** GET /api/v1/companies 쿼리. 전부 선택 — 없으면 그 조건이 빠진다(전체 브라우즈). */
export type CompanySearchQuery = {
  /** 통합 검색어. 회사명·소개·태그·장비명 등 도큐먼트 전체를 훑는다 */
  keyword?: string;
  // 고급검색: 지정한 필드에만 부분일치
  companyName?: string;
  introTitle?: string;
  content?: string;
  ceoName?: string;
  address?: string;
  detailAddress?: string;
  reference?: string;
  equipment?: string;
  material?: string;
  // 패싯: 차원 안에서는 OR. 카테고리는 후손 서브트리까지 잡힌다.
  // 인증만 예외 — type(경영시스템/산업특화/시장진입) 안에서는 OR, type 끼리는 AND.
  certificationIds?: number[];
  industryIds?: number[];
  categoryIds?: number[];
  /** 1-based. 기본 20, 최대 100 */
  page?: number;
  size?: number;
};

// ===== 회사 상세(공개) =====

export type ContactResponse = {
  contactName: string;
  position: string | null;
  phone: string | null;
  email: string | null;
};

export type GalleryImageResponse = {
  imageUrl: string;
  imageType: ImageType;
  displayOrder: number;
};

export type ProjectReferenceResponse = {
  projectTitle: string;
  achievements: string | null;
  partners: string | null;
  period: string | null;
  thumbnailUrl: string | null;
};

export type CategoryRef = {
  id: number;
  categoryName: string;
  slug: string;
  depth: number;
  iconUrl: string | null;
};

export type CertificationRef = {
  id: number;
  certificationName: string;
  type: CertificationType;
};

export type CountryRef = {
  id: number;
  /** ISO alpha-2. 국기 아이콘 렌더에 쓴다 */
  code: string;
  nameKo: string;
  nameEn: string;
  continent: Continent;
};

export type RegionRef = {
  id: number;
  code: string;
  name: string;
  /** 화면에 그대로 쓰는 완성형 표기("경기 전역" / "경기 오산") */
  displayName: string;
  level: RegionLevel;
};

export type IndustryRef = {
  id: number;
  industryName: string;
  slug: string;
  iconUrl: string | null;
};

/** GET /api/v1/companies/{id} — 누구에게 보여도 안전한 필드만. 사업자번호·소유정보는 없다. */
export type CompanyPublicResponse = {
  id: number;
  companyName: string;
  ceoName: string;
  /**
   * yyyy-MM-dd. **null 이 될 수 있다** — Company 엔티티에서 이 컬럼만 NOT NULL 이 아니다
   * (companyName·ceoName 은 필수). 개업일자는 국세청 인증본에서 채워지는 값이라 등록 경로에
   * 따라 비어 있을 수 있고, 시드 C20 이 그 표본이다.
   */
  establishmentDate: string | null;
  // postalCode 는 없다 — 백엔드가 공개 응답에서 의도적으로 뺐다(화면에 안 쓰이고 도로명·지번으로 충분).
  roadAddress: string | null;
  jibunAddress: string | null;
  detailAddress: string | null;
  website: string | null;
  logoUrl: string | null;
  /** 상세에서는 히어로 배경. 갤러리(galleryImages)와는 별개의 값이다 */
  coverImageUrl: string | null;
  introTitle: string | null;
  content: string | null;
  trlLevel: TrlLevel | null;
  videoUrl: string | null;
  leadTime: string | null;
  asInfo: string | null;
  pricingType: PricingType | null;
  brandColor: string | null;

  /** 에디터 선정 큐레이션 배지 */
  verified: boolean;
  /** 국세청 사업자 확인 배지 — verified 와 다른 축이라 따로 그린다 */
  businessVerified: boolean;
  featured: boolean;
  spotlight: boolean;

  likedByMe: boolean;
  favoritedByMe: boolean;

  /**
   * 대표 1건만. 없으면 null.
   * 비로그인 뷰어에게는 담당자가 있어도 null 이다 — 그때는 contactLoginRequired 가 true 로 온다.
   */
  representativeContact: ContactResponse | null;
  /**
   * 담당자 연락처가 **있지만** 로그인해야 볼 수 있어서 비웠다는 표시.
   * null 인 representativeContact 가 "담당자 없음"인지 "가려짐"인지를 이것으로 가른다.
   * 소유자·관리자 상세(profile)에서는 늘 false 다.
   */
  contactLoginRequired: boolean;
  galleryImages: GalleryImageResponse[];
  representativeReference: ProjectReferenceResponse | null;
  materialNames: string[];
  equipmentNames: string[];
  tagNames: string[];
  categories: CategoryRef[];
  certifications: CertificationRef[];
  countries: CountryRef[];
  regions: RegionRef[];
  industries: IndustryRef[];
};

/**
 * GET /api/v1/companies/{id}/private — 소유자 전용 상세. 공개 응답(profile)에 운영 정보(meta)를 덧붙인 합성이다.
 * profile 은 공개 응답 그대로라, 공개에서 일부러 줄인 값(우편번호 · 레퍼런스 이미지 전체)은 meta 로 따로 온다.
 */
export type CompanyDetailResponse = {
  profile: CompanyPublicResponse;
  meta: CompanyManagementMeta;
};

export type CompanyManagementMeta = {
  businessNumber: string | null;
  /** 공개 profile 에는 없다 — 수정 화면용 */
  postalCode: string;
  registrationSource: RegistrationSource;
  registeredBy: number | null;
  ownerUserId: number | null;
  claimed: boolean;
  spotlightOrder: number;
  verified: boolean;
  /** true 면 대표자명·개업일자는 일반 수정으로 못 바꾼다(재인증으로만) */
  businessVerified: boolean;
  businessVerifiedAt: string | null;
  featured: boolean;
  spotlight: boolean;
  deleted: boolean;
  visibility: CompanyVisibility;
  /**
   * 대표 레퍼런스의 이미지 전부(표시 순서). profile.representativeReference 는 표지 한 장뿐이라,
   * 레퍼런스 전체 교체(PUT) 전에 수정 화면은 이 목록으로 채워야 나머지 장이 지워지지 않는다.
   */
  representativeReferenceImages: GalleryImageResponse[];
  createdAt: string;
  updatedAt: string;
};

/**
 * PATCH /api/v1/companies/{id} — 본체 부분 수정. **키 생략(=null)은 미변경, "" 는 비우기.**
 * 기업명·도로명·상세주소는 비울 수 없고, enum·날짜는 비우기를 지원하지 않는다(값이 오면 교체만).
 * 우편번호는 5자리 숫자만(빈 값 불가).
 */
export type CompanyUpdateRequest = Partial<{
  companyName: string;
  ceoName: string;
  establishmentDate: string;
  postalCode: string;
  roadAddress: string;
  jibunAddress: string;
  detailAddress: string;
  website: string;
  logoUrl: string;
  coverImageUrl: string;
  introTitle: string;
  content: string;
  trlLevel: TrlLevel;
  videoUrl: string;
  leadTime: string;
  asInfo: string;
  pricingType: PricingType;
  brandColor: string;
}>;

/** POST /api/v1/companies/{id}/verification — 국세청 인증 회사의 대표자명·개업일자 변경 창구 */
export type CompanyReverificationRequest = { ceoName: string; businessStartDate: string };
export type CompanyReverificationResponse = {
  businessNumber: string;
  ceoName: string;
  businessStartDate: string;
  verifiedAt: string;
};

/**
 * 카드 몸통(CoverCard·TagRow)이 실제로 읽는 필드. 공개·소유자 카드(CompanySummary)와 관리자 카드(AdminCompanySummary)가
 * 둘 다 들어와야 해서 전체 타입 대신 이 부분집합을 받는다.
 */
export type CardCompany = Pick<
  CompanySummary,
  "id" | "companyName" | "introTitle" | "logoUrl" | "coverImageUrl" | "address" | "verified" | "categoryNames" | "tagNames"
>;

// ===== 관리자 =====

/** GET /api/v1/admin/companies — 관리자 목록 카드. 삭제·비공개 회사도 온다(필터로 가른다) */
export type AdminCompanySummary = CardCompany & {
  /** 국세청 사업자 확인. verified(에디터 선정)와 다른 축 */
  businessVerified: boolean;
  /** 추천 레일 노출. 순수 관리자 큐레이션이라 끄면 바로 레일에서 빠진다 */
  featured: boolean;
  /** 스팟라이트 **수동 고정** */
  spotlight: boolean;
  deleted: boolean;
  visibility: CompanyVisibility;
  /** null = 소유자 미연동(관리자 대신등록 등) */
  ownerUserId: number | null;
  registrationSource: RegistrationSource;
  createdAt: string;
  updatedAt: string;
  industryNames: string[];
};

/** 관리자 회원 목록 한 줄(`GET /admin/users`). 탈퇴 회원은 이메일·이름이 익명화돼 온다 */
export type AdminUserSummary = {
  id: number;
  email: string;
  name: string;
  /** 소셜 가입자는 null */
  phone: string | null;
  createdAt: string; // ISO-8601 LocalDateTime
  userRole: UserRole;
  userStatus: UserStatus;
};

/** 가입 경로. 소셜 연결에서 도출한다 — 연결이 없으면 자체 가입(EMAIL) */
export type SignupMethod = "EMAIL" | "NAVER" | "GOOGLE";

/** 관리자 회원 상세(`GET /admin/users/{id}`). 조회 전용 */
export type AdminUserDetail = {
  id: number;
  email: string;
  name: string;
  nickname: string | null;
  phone: string | null;
  userStatus: UserStatus;
  userRole: UserRole;
  /** 탈퇴 회원은 null — 탈퇴 때 소셜 연결이 지워져 알 수 없다 */
  signupMethod: SignupMethod | null;
  createdAt: string; // ISO-8601 LocalDateTime
  updatedAt: string | null;
  /** 탈퇴 회원만 값이 있다 */
  deletedAt: string | null;
};

/**
 * 관리자 회원 목록 조건. keyword 는 이메일 또는 이름 부분일치(대소문자 무시, 최대 100자) — 비우면 전체.
 * 정렬은 가입 최신순 고정이다.
 */
export type AdminUserQuery = {
  keyword?: string;
  page?: number;
  size?: number;
};

/** 관리자 목록 필터. 불리언은 생략 = 상관없음, true/false = 그 값만 */
export type AdminCompanyQuery = {
  verified?: boolean;
  featured?: boolean;
  spotlight?: boolean;
  deleted?: boolean;
  companyName?: string;
  ownerUserId?: number;
  page?: number;
  size?: number;
};

/** PATCH /api/v1/admin/companies/{id}/flags — 보낸 키만 바뀐다(생략 = 그대로) */
export type AdminCompanyFlagsRequest = Partial<{
  verified: boolean;
  featured: boolean;
  spotlight: boolean;
}>;

// ===== 옵션(마스터) =====

/** GET /api/v1/categories — 트리(children 재귀, depth 1~3) */
export type CategoryPublicResponse = {
  id: number;
  categoryName: string;
  slug: string;
  depth: number;
  iconUrl: string | null;
  children: CategoryPublicResponse[];
};

/** GET /api/v1/industries */
export type IndustryPublicResponse = {
  id: number;
  industryName: string;
  slug: string;
  iconUrl: string | null;
};

/** GET /api/v1/certifications — type 별로 프론트가 드롭다운을 나눈다 */
export type CertificationPublicResponse = {
  id: number;
  certificationName: string;
  slug: string;
  type: CertificationType;
};

/** GET /api/v1/countries — 250건 평면. 대륙 그룹핑은 프론트가 continent 로 묶는다 */
export type CountryPublicResponse = {
  id: number;
  code: string;
  nameKo: string;
  nameEn: string;
  continent: Continent;
};

/** GET /api/v1/domestic-regions — 전국/시도/시군구 트리. 자식은 가나다순으로 이미 정렬돼 있다 */
export type DomesticRegionPublicResponse = {
  id: number;
  shortName: string;
  displayName: string;
  level: RegionLevel;
  children: DomesticRegionPublicResponse[];
};
// ===== 회사 등록(자가등록) =====

/** POST /api/v1/companies/verification — 국세청 사업자 확인. 하이픈은 있어도 없어도 된다 */
export type CompanyVerificationRequest = {
  businessNumber: string;
  ceoName: string;
  /** yyyy-MM-dd. 설립일이 아니라 사업자등록증의 개업연월일이다 */
  businessStartDate: string;
};

export type CompanyVerificationResponse = {
  verificationId: number;
  /** 정규화된 숫자 10자리(하이픈 없음) */
  businessNumber: string;
  ceoName: string;
  businessStartDate: string; // yyyy-MM-dd
  expiresAt: string; // ISO LocalDateTime
};

export type ContactRequest = {
  contactName: string;
  position: string | null;
  phone: string | null;
  email: string | null;
};

export type ImageRequest = { imageUrl: string; imageType: ImageType };

export type ReferenceRequest = {
  projectTitle: string | null;
  achievements: string | null;
  partners: string | null;
  period: string | null;
  imageUrls: string[];
};

/** 마스터에서 고른 인증은 id 만, "기타"(ETC)를 골랐을 때만 customName 을 함께 보낸다 */
export type CertificationRequest = { certificationId: number; customName: string | null };

/**
 * POST /api/v1/companies 본문이자 초안(PUT /drafts/{businessNumber}) payload.
 * 신원 3종(사업자번호·대표자명·개업일자)은 자리 자체가 없다 — 서버가 인증본에서 채운다.
 * 표시 순서(displayOrder)는 보내지 않는다. 배열 순서가 곧 순서다.
 */
/**
 * POST /api/v1/admin/companies — 관리자 등록. 자가등록 본문에서 인증 식별자를 빼고 신원 3종을 직접 싣는다.
 * 국세청 인증을 거치지 않으며, 소유자 미연동으로 만들어진다.
 * 사업자번호(숫자 10자리, 하이픈 허용)·개업일자는 선택, 대표자명은 필수.
 */
export type CompanyCreateRequest = Omit<MyCompanyCreateRequest, "verificationId"> & {
  businessNumber: string | null;
  ceoName: string | null;
  establishmentDate: string | null;
};

export type MyCompanyCreateRequest = {
  verificationId: number | null;
  companyName: string | null;
  postalCode: string | null;
  roadAddress: string | null;
  jibunAddress: string | null;
  detailAddress: string | null;
  website: string | null;
  logoUrl: string | null;
  coverImageUrl: string | null;
  introTitle: string | null;
  content: string | null;
  trlLevel: TrlLevel | null;
  videoUrl: string | null;
  leadTime: string | null;
  asInfo: string | null;
  pricingType: PricingType | null;
  brandColor: string | null;
  visibility: CompanyVisibility | null;
  contacts: ContactRequest[] | null;
  images: ImageRequest[] | null;
  references: ReferenceRequest[] | null;
  materialNames: string[] | null;
  equipmentNames: string[] | null;
  tagNames: string[] | null;
  categoryIds: number[] | null;
  certifications: CertificationRequest[] | null;
  countryIds: number[] | null;
  domesticRegionIds: number[] | null;
  industryIds: number[] | null;
};

/**
 * GET /api/v1/companies/drafts/{businessNumber}.
 * `verification` 은 **지금 이 번호로 발행에 쓸 인증**이다(payload.verificationId 는 저장 당시 값이라 낡을 수 있다).
 * 이어쓸 인증이 없으면 null — 사업자 인증부터 다시 받아야 한다.
 */
export type CompanyDraftResponse = {
  payload: MyCompanyCreateRequest;
  updatedAt: string; // ISO LocalDateTime
  verification: CompanyVerificationResponse | null;
};

// ===== 메타(폼을 그리는 근거) =====

/** GET /api/v1/meta/options — 서버가 라벨을 소유하는 선택지(trlLevel·pricingType) */
export type EnumOption = { value: string; label: string };
export type OptionsResponse = Record<string, EnumOption[]>;

/** 규칙 1건. type 은 required · maxLength · minLength · maxItems 등 */
export type ConstraintRule = { type: string; value?: number; message: string };

/** 규칙도 하위 필드도 없는 키는 빠져서 온다(빈 배열을 내려보내지 않는다) */
export type FieldConstraints = {
  field?: string;
  rules?: ConstraintRule[];
  fields?: FieldConstraints[];
  items?: FieldConstraints;
};

/** GET /api/v1/meta/constraints/{form} — fields 는 폼 순서 */
export type FormConstraintsResponse = {
  form: string;
  rules?: ConstraintRule[];
  fields?: FieldConstraints[];
};

/** GET /api/v1/meta/upload — 한 장당 제약. 배포마다 달라질 수 있어 화면에 박지 않는다 */
export type UploadConstraintsResponse = {
  maxFileSizeBytes: number;
  allowedContentTypes: string[];
  allowedExtensions: string[];
};

/** POST /api/v1/uploads. url 은 상대경로(/api/v1/files/…)라 그대로 <img src> 와 요청 본문에 쓴다 */
export type UploadResponse = { url: string; contentType: string; size: number };
