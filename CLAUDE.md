# [주]건양에너지 홈페이지 프로젝트 가이드 (CLAUDE.md)

이 문서는 **Claude 및 다른 AI 에이전트·개발 도구**가 `(주)건양에너지` 홈페이지 작업을 오차 없이 바로 이어갈 수 있도록 전체 구조, 절대 규칙, 디자인 확정 사항, 회사 정보, Git 한글 이력관리 및 배포 방법을 정리한 공식 인수인계 문서입니다.

---

## 1. 프로젝트 기본 정보
- **프로젝트명**: 농업용기자재 전문기업 `[주]건양에너지` 공식 홈페이지
- **로컬 경로**: `D:\안티작업\(주)건양에너지`
- **운영 주소**: https://www.geonyang.shop/
- **GitHub 저장소**: `https://github.com/skugskug/myhom.git` (`main` 브랜치)
- **배포 방식**: `main` 브랜치 푸시 시 **Vercel 자동 배포**
- **기술 스택**: 순수 HTML5 / CSS3 / Vanilla JavaScript (외부 프레임워크·빌드 도구 없음, Pretendard CDN + 로컬 `RiaSans` 폰트 + FontAwesome 6.5.1)

---

## 2. 절대 지켜야 할 핵심 규칙
1. **PC 화면(너비 `768px` 초과) 디자인 및 코드 절대 변경 금지**
   - 데스크톱 `1440px` 기준 기존 레이아웃(전체 높이 `6213px`)과 WebGL 3D 실린더 히어로를 그대로 유지해야 합니다.
   - `style.css`는 가능하면 수정하지 않고, 모바일 변경은 `mobile.css`에서 처리합니다.
2. **모바일 규칙은 `mobile.css`의 `@media (max-width: 768px)` 안에만 작성**
   - `@media (min-width: 769px)`에는 모바일 전용 마크업(`.m-only`, `.m-lightbox`) 숨김 규칙만 유지합니다.
3. **단일 HTML 파일(`index.html`) 유지**
   - 모바일용 별도 페이지(`/m/`, `mobile.html` 등)나 별도 URL을 만들지 않습니다.
   - `<meta name="viewport" content="width=device-width, initial-scale=1.0">` 유지.
4. **모바일 품질 기준 (`360px` · `390px` 기준)**
   - **가로 스크롤 0px** (`document.documentElement.scrollWidth === document.documentElement.clientWidth`).
   - **사진 잘림 0%**: 제품·특허증·히어로 이미지는 `object-fit: contain`으로 중요 부위가 잘리지 않게 유지.
   - **세로 1열 스택**: PC에서 가로로 나란히 놓인 카드·사진·지도 버튼 등은 모바일에서 위아래로 쌓이게 유지.
   - **터치 친화적 버튼**: 주요 버튼 최소 높이 `48px~52px`, 본문 기본 폰트 `16px`, `word-break: keep-all`.

---

## 3. 핵심 파일 구조
| 파일 / 폴더 | 역할 |
| :--- | :--- |
| `index.html` | 단일 메인 페이지 (PC 원본 마크업 + `.m-only` 모바일 전용 앱바·드로어·히어로·3모델 비교표·하단 바) |
| `style.css` | PC 메인 스타일시트 (`@font-face` `RiaSans`, `SCoreDream6` 포함). PC 변경 금지. |
| `mobile.css` | `768px` 이하 모바일 전용 스타일시트 (`index.html`에서 `style.css` 다음에 로드됨) |
| `main.js` | WebGL 3D 실린더 히어로, 제품 필터 탭, 모바일 햄버거 드로어, 히어로 슬라이더 도트, 이미지 확대 라이트박스, 상담 접수(`localStorage` + FormSubmit AJAX) 및 관리자 모달 |
| `assets/` | 브랜드 로고(`brand_logo.svg`, `brand_logo_white.png`), `fonts/RiaSans-*.ttf`, `3d_hero/slide_1~9.jpg`, 제품 사진(`pdf_heater_1~2.jpg`, `pdf_dehum_1~2.jpg`, `pdf_sprayer_1~2.jpg`), 과수 배너(`pdf_crops_banner.jpg`), 특허증(`cert_*.jpg`), 카탈로그 PDF |
| `.gitmessage.txt` | 한글 Git 커밋 메시지 템플릿 |
| `GIT_이력관리_안내.md` | 한글 Git 이력관리 규칙 안내서 |
| `backup_모바일수정전_20261128/` | 모바일 개편 전 원본 백업 폴더 (Git 커밋 금지) |

---

## 4. 공식 회사 정보 (수정 시 반드시 일치시킬 것)
- **상호**: 농업용기자재 전문기업 `[주]건양에너지` (주식회사건양에너지 / GEONYANG ENERGY CO., LTD.)
- **대표이사**: 강원경
- **사업자등록번호**: `616-81-81578`
- **주소**: `제주특별자치도 제주시 연삼로 728(화북이동)`
- **대표전화 (TEL)**: `(064)725-2335`
- **팩스 (FAX)**: `(064)725-2334`
- **휴대폰 (H.P)**: `010-2623-3399`
- **공식 이메일**: **`kykw3399@naver.com`**
  - ⚠️ 과거 이메일(`kwk7701@hanmail.net`)은 더 이상 사용하지 않습니다. `index.html` 화면 표시 및 `main.js` FormSubmit 전송 주소 모두 `kykw3399@naver.com`으로 통일되어 있습니다.
- **공인 인증 및 특허**:
  - 한국전기용품안전인증업체 (`SP07001-20001`), IP55 방진·방수등급, FTA 보조사업 지정 도내 생산업체
  - 특허증 `제 10-2528077 호` (히트펌프를 이용한 냉난방 및 제습장치)
  - 실용신안등록증 `제 20-0495637 호` (비닐하우스 환풍기용 고정 프레임 및 이를 포함하는 환풍기)
  - 실용신안등록증 `제 20-0495344 호` (비닐하우스 이동장치용 레일 시스템)
- **3대 주력 제품군**:
  1. **농업용 유류 난방기**: `KY-300` (30만Kcal/h) / `KY-250` (25만Kcal/h) / `KY-200` (20만Kcal/h)
  2. **제습 냉난방기 (히트펌프)**: 냉매 `410a`, 전기 `380v~4선`, 크기 `800*1600*1700`, 제습량 `1,170 L/1일`
  3. **무인방제기 (중앙고정 레일식 특허)**: 분당 15L 살포, 운반기 겸용 적재하중 120Kg
- **관리자 접수확인 모달**: 푸터 하단 버튼으로 접근 (`main.js` 내부 설정 참조)

---

## 5. 사용자 검수로 확정된 모바일 디자인 디테일
아래 사항은 사용자가 직접 화면을 보고 확정한 세부 규칙이므로 임의로 되돌리지 마세요.
- **상단 히어로**:
  - `전기용품 안전인증 SP07001-20001`, `FTA 보조사업 지정 도내 생산업체` 배지 앞 마크(KC 이미지·아이콘) 제거, 기존 대비 20% 축소(`font-size: 0.65rem`, `padding: 4px 11px`), 가운데 정렬.
  - 메인 타이틀(`농업용 온풍난방기` / `히트펌프 제습냉난방기` / `무인방제기`): PC 홈페이지와 동일한 `RiaSans` 서체, `#e50012`(빨강)·`#004ea2`(파랑), `1.93rem`(360px: `1.72rem`), 가운데 정렬.
  - 하단 리드 문구(`1984년 ... 제주 본사...`)까지 전부 가운데 정렬.
- **3대 주력 제품 카드**:
  - 섹션 헤더, 3개 원형 배지, 제품명·소제목·설명 전부 가운데 정렬.
  - 제품 사진 2장은 1열 세로 스택 + 가로폭 `100%` 동일 확대(`max-height: none`, `padding: 0`) — 특히 무인방제기 `상부 고정 레일 구동부` 사진이 윗 사진 가로폭과 일치하도록 유지.
  - 제습 냉난방기 설명에서 `● 냉풍제습, 온풍제습(국내 유일)`은 모바일에서 줄 내림(`<br class="m-only">`).
- **제품사양 섹션**:
  - 3종 사양 제목 앞 빨간 아이콘(`<i>`) 숨김.
  - 유류 난방기는 PC 5열 표 숨기고 `.m-spec-compare` 3모델 비교표 표시.
  - 제습 냉난방기는 2열 풀폭 스택(`92px` 라벨 + `1fr` 값) 및 `(특허 제10-2528077호 · 냉풍/온풍제습)` 줄 내림.
  - 무인방제기는 `모든 농약 사람보다 더 세밀한 살포!` 및 `운반기 겸용 적재 하중 120Kg` 줄 내림.
- **8대 인증 & 녹색 박스**:
  - KC 마크 바로 뒤에 `한국전기용품안전인증업체` 한 줄 유지 + `(SP07001-20001)` 줄 내림.
  - 녹색 박스 내 `한국전기용품안전인증업체` 뒤 `(SP07001-20001)` 줄 내림, 로고 아래 `TEL` / `FAX` / `H.P` 각각 줄 분리.
- **푸터 하단**:
  - `대표이사: 강원경` 뒤 `사업자등록번호: 616-81-81578` 줄 내림, `H.P:010-2623-3399` 줄 내림.

---

## 6. Git 한글 이력관리 및 배포 방법

### Git 실행 파일 경로 (Windows PowerShell)
기본 PATH에 `git`이 없을 경우 아래 경로를 사용합니다:
```powershell
$git = "C:\Users\user\AppData\Local\github-copilot-git-2.56.0-2\cmd\git.exe"
```

### 적용 완료된 로컬 Git 설정
- 한글 파일명/로그 깨짐 방지: `core.quotepath = false`, `i18n.commitEncoding = utf-8`, `i18n.logOutputEncoding = utf-8`
- 한글 커밋 템플릿: `commit.template = .gitmessage.txt`
- SSL 인증서 정상 검증 설정: `http.sslBackend = openssl`, `http.sslCAInfo = C:/Users/user/AppData/Local/github-copilot-git-2.56.0-2/ucrt64/etc/ssl/certs/ca-bundle.crt`
- 기준 복원 태그: `v1.0-모바일배포완료` (커밋 `7454392`)

### 한글 커밋 말머리 규칙
모든 커밋 메시지는 **한글**로 작성하며 아래 말머리를 사용합니다:
- `[추가]` / `[수정]` / `[모바일]` / `[디자인]` / `[버그수정]` / `[설정]` / `[삭제]`

### 수정 후 커밋 및 배포 절차
```powershell
$git = "C:\Users\user\AppData\Local\github-copilot-git-2.56.0-2\cmd\git.exe"
cd "D:\안티작업\(주)건양에너지"
& $git status --short
& $git add index.html mobile.css main.js
& $git commit -m "[모바일] 변경 내용 한글 요약"
& $git push origin main
```
- `origin main`에 푸시하면 약 10~20초 내에 **https://www.geonyang.shop/** 에 자동 배포됩니다.
- ⚠️ `backup_모바일수정전_20261128/` 등 임시/백업 폴더는 스테이징하지 마세요.
- ⚠️ 사용자 요청 없이 임의로 배포(`git push`)하지 말고, 수정 후 미리보기 확인을 받은 뒤 배포하세요.
