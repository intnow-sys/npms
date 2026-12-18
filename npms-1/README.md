# NPMS-1 설비관리 솔루션 홈페이지 + 관리자 화면

- 홈페이지: `/` (index.html) · 관리자: `/admin/` · 배포: Vercel 프로젝트 npms-1 (https://npms-1.vercel.app), GitHub Pages(/npms/npms-1/)는 화면만 보이고 API는 없음
- 원본은 ../npms 복사, dxk.co.kr(SOLRI SYSTEM) 로고·파비콘·색상 반영

## 구성
- `api/inquiries.js` 문의 접수(공개 POST) · 목록/상태·메모/삭제(관리자)
- `api/content.js` 회사 정보·공지사항 조회(공개 GET) · 수정(관리자 PUT)
- `api/login.js` 관리자 로그인 → 12시간 토큰 · `api/health.js` DB 상태
- `lib/db.js` Neon Postgres(DATABASE_URL 또는 POSTGRES_URL). 표는 첫 호출 때 자동 생성 (inquiries, site_content)
- 홈페이지는 /api/content 로 회사 정보·공지를 불러오고, 문의 폼은 /api/inquiries 로 저장. API가 없으면 기본값 표시

## Vercel 환경변수
- `DATABASE_URL` : Vercel > Storage > Neon 연결 시 자동 입력
- `ADMIN_PASSWORD` : 관리자 비밀번호 (8자 이상, 직접 입력)

## 로컬
- `npm install` → `ADMIN_PASSWORD=아무거나8자이상 npm run dev` (DB 없으면 PGlite 내장 DB)
- `npm test` API 점검
