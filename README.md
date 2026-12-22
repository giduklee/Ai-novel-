# AI 소설가든

**AI와 함께 쓴 이야기를 숨기지 않고 나누는 AI 웹소설 · AI 영상 공유·열람 플랫폼 (MVP v0.3)**

판타지부터 미스터리까지, AI로 쓰든 AI와 함께 쓰든 당당하게 올리고 편안하게 읽는 곳입니다.
모든 작품에 AI 활용 방식(AI로 씀 / AI 보조 / 직접 창작)을 투명하게 표기합니다.
이제 **AI 드라마·영화·숏츠(유튜브 링크 공유)**와 **실시간 인기 순위**, **선택적 Google 로그인**, **한국어/English 언어 전환**까지 한곳에서 만날 수 있습니다.

- 주소: https://giduklee.github.io/Ai-novel-/
- 검색·공유 최적화: `robots.txt`, `sitemap.xml`, `og-image.png`, Open Graph / Twitter Card / JSON-LD(`WebSite`) 메타 태그, canonical 링크 포함
- 파일 하나(`index.html`)로 동작하는 모바일·PC용 단일 HTML 웹입니다. GitHub Pages에서 열리며, Firebase(무료 Spark 플랜)의 **Anonymous Auth + Cloud Firestore**로 모든 방문자가 올린 글·댓글·영상을 실시간으로 함께 봅니다.

> **저장 방식 안내 (v0.3 — AI 드라마·영화 · 인기 순위 추가)**
> - **작품·회차·좋아요·조회수·댓글**은 Firebase 프로젝트 `ai-novel-garden`의 Cloud Firestore(서울 리전 `asia-northeast3`)에 실시간 저장됩니다. 방문자는 익명 로그인으로 자동 연결되어, 회원가입 없이도 글을 올리고 본인의 글·댓글을 수정/삭제할 수 있습니다.
> - **Google 로그인(선택)** — 헤더의 `로그인` 버튼으로 원할 때만 Google 계정을 연결할 수 있습니다. 익명 계정에 `linkWithPopup`으로 먼저 연결해 지금까지 올린 글·영상이 그대로 이어지고, 이미 가입된 Google 계정이면 `signInWithPopup`으로 그 계정에 로그인합니다(`auth/credential-already-in-use` 자동 처리). 팝업이 차단되면 리디렉션 방식으로 자동 전환하며, 로그아웃하면 다시 익명 로그인으로 복귀해 모든 기능을 계속 이용할 수 있습니다. 로그인한 경우 필명 칸이 비어 있으면 Google 표시 이름을 기본값으로 채워 주며, 이메일은 공개 글에 절대 노출하지 않습니다.
> - **개인정보처리방침** — 푸터의 `개인정보처리방침` 링크로 모달을 열어 확인할 수 있습니다(수집 항목: Google 로그인 시 이름·이메일·프로필 사진 URL, 저장 위치: Firebase 서울 리전, 제3자 제공 없음, 보관·삭제 및 문의 `fulfill8888@gmail.com`, localStorage 사용 안내).
> - **AI 드라마·영화**는 영상 파일을 저장하지 않고 **유튜브 링크의 11자리 영상 ID만** Firestore `videos` 컬렉션에 저장합니다(용량 0). 재생은 유튜브 공식 임베드(`https://www.youtube.com/embed/{videoId}?rel=0`)로 이루어지고, 썸네일도 유튜브 공식 주소(`img.youtube.com/vi/{videoId}/hqdefault.jpg`)를 그대로 불러옵니다. 원작자가 퍼가기를 끈 영상은 ‘유튜브에서 보기 ↗’로 열 수 있습니다.
> - **인기 순위**는 저장된 소설·영상 데이터의 좋아요·조회수를 기준으로 앱 안에서 실시간 계산합니다(좋아요 TOP / 조회수 TOP / 종합 인기 = 좋아요 × 3 + 조회수).
> - **신고 내역**은 Firestore `reports` 컬렉션으로 접수됩니다. 이 컬렉션은 쓰기(접수)만 허용하고 읽기는 막아 두어 운영자(콘솔 관리자)만 열람합니다. 내가 접수한 내역은 이 기기의 ‘신고 내역’ 탭에 남습니다. 영상 신고는 접수 코드 `RV-`로 시작하고 사유에 `🎬 영상 ·`이 붙습니다(게시된 `reports` 규칙이 허용 필드 목록을 제한하고 있어, 별도 필드를 더하지 않고 기존 `reason`/`reasonValue`(`video:…`)에 구분을 담습니다).
> - **북마크(내 서재)·글자 크기·테마(화이트/세피아/다크)** 같은 개인 설정은 이 기기 브라우저(`localStorage`)에만 저장됩니다.
> - 인터넷 연결이 끊기거나 Firebase 연결에 실패하면 자동으로 **오프라인 저장 모드**로 전환되어 같은 기능이 이 기기(`localStorage`)에서 계속 동작합니다.
> - 첫 방문 시 Firestore가 비어 있으면 샘플 작품 6편(고정 ID `sample-1`~`sample-6`)이 자동으로 1회 시딩됩니다. `videos` 컬렉션은 비어 있는 상태로 시작하며, 첫 영상을 직접 올리면 바로 순위에 반영됩니다.

## Firebase 구성

| 항목 | 값 |
|---|---|
| 프로젝트 | `ai-novel-garden` (Spark 무료 플랜 · Google Analytics 미사용) |
| 웹 앱 | `ai-novel-web` (호스팅 미사용 — GitHub Pages 배포) |
| Authentication | 익명(Anonymous) 로그인 기본 + **선택적 Google 로그인** 사용 설정(공개 이름 `AI 소설가든`, 지원 이메일 `fulfill8888@gmail.com`), 승인된 도메인에 `giduklee.github.io` 추가 |
| Cloud Firestore | `(default)` · 위치 `asia-northeast3` (서울) · 프로덕션 모드 |
| SDK | Firebase JS SDK modular CDN `10.14.1` (`firebase-app`, `firebase-auth`, `firebase-firestore`) |

### Firestore 보안 규칙 요약

- `novels/{novelId}` — 읽기 누구나(`true`), 생성은 로그인 사용자 본인(`authorUid == request.auth.uid`)만 허용하고 필드·길이 검증.
  수정은 ⓐ 작가 본인(`authorUid` 유지) 또는 ⓑ `likes` ±1만, ⓒ `views` +1만 허용. 삭제는 작가 본인만.
- `novels/{novelId}/comments/{commentId}` — 읽기 누구나, 생성은 로그인 사용자(작성자 uid), 수정 불가, 삭제는 댓글 작성자만.
- `reports/{reportId}` — 생성(접수)은 로그인 사용자만(허용 필드 목록 제한), 읽기·수정·삭제는 모두 불가(운영자 콘솔 전용).
- `videos/{videoId}` — 읽기 누구나, 생성은 로그인 사용자, 수정은 작성자 또는 `likes`/`views`만, 삭제는 작성자만.
- 그 밖의 모든 경로는 읽기·쓰기 거부.

## 주요 기능

- **상단 메인 섹션 3탭** — `📖 AI 소설` / `🎬 AI 드라마 · 영화` / `🏆 인기 순위` (`#/` · `#/videos` · `#/ranking` 해시 경로)
- **한국어 | EN 언어 전환** — 헤더의 `한국어 | EN` 토글(모바일에서는 `KO | EN`)로 모든 UI 라벨·모달·토스트·`<title>`·`<html lang>`을 전환하며, 선택한 언어는 `localStorage`(`aing.v1.prefs.lang`)에 저장되어 새로고침해도 유지됩니다. 방문자가 직접 올린 소설 제목·본문·댓글·영상 제목은 원문 그대로 표시합니다.
- **실시간 공용 서재** — 모든 방문자가 올린 작품·댓글·좋아요·조회수가 Firestore에서 실시간 동기화 (`☁️ 실시간 공용 저장 중` 배지 표시, 실패 시 `📴 오프라인 저장 모드` 자동 폴백)
- **선택적 Google 로그인** — 우측 상단 `로그인` 버튼 → Google 계정 연결(익명 계정에 연결 후 기존 글·영상 유지, 이미 가입된 계정이면 로그인 전환, 팝업 차단 시 리디렉션 폴백). 로그인 후에는 프로필 사진·이름 버튼을 눌러 계정 메뉴에서 이메일 확인, `내 서재` 바로가기, `내 글·영상 보기`, `로그아웃`(→ 익명 로그인 자동 복귀)을 이용할 수 있습니다. 오프라인 모드에서는 안내 토스트를 표시합니다.
- **개인정보처리방침** — 푸터 `개인정보처리방침` 링크로 모달 열기
- **샘플 작품 6편 12화** — 작품마다 2화씩 들어 있어 바로 읽어 볼 수 있습니다. (Firestore 첫 연결 시 고정 ID로 1회 시딩)
- **AI 소설 둘러보기** — 제목·작가·태그 검색, 장르 필터, AI 활용 구분 필터, 최신순·인기순(좋아요)·조회수순 정렬
- **리더(읽기 화면)** — 글자 크기 4단계(작게·보통·크게·아주 크게), 배경 테마 화이트·세피아·다크, 회차 이동, 좋아요·북마크·신고
- **글 올리기** — 새 작품 올리기 모달: 제목·작가·장르, AI 활용 방식과 사용한 AI 도구 표기, 태그, 한 줄 소개, 회차 추가
- **🎬 AI 드라마 · 영화 (유튜브 임베드 공유)**
  - 유튜브 주소 파서: `youtube.com/watch?v=…`, `youtu.be/…`, `youtube.com/shorts/…`, `youtube.com/embed/…`, `youtube.com/live/…`, `m.youtube.com`, `music.youtube.com` 등에서 11자리 `videoId` 자동 추출
  - 영상 올리기 모달: 링크 입력 즉시 썸네일 미리보기, 제목, 제작자 필명, 분류(`AI 드라마`/`AI 단편영화`/`AI 뮤직비디오`/`AI 예고편`/`AI 애니`/`AI 숏츠`), 사용한 AI 도구(Runway/Kling/Sora/Veo/기타, 선택), 한 줄 소개, `본인 제작 또는 공개 영상 큐레이션 · 불법물 아님` 동의 체크 → Firestore `videos` 컬렉션에 실시간 저장 (오프라인 시 `localStorage` 폴백)
  - 영상 시청 모달: `https://www.youtube.com/embed/{videoId}?rel=0` 공식 iframe 재생, 제목·제작자·분류·AI 도구·한 줄 소개, 좋아요(♡), 조회수 자동 +1, `유튜브에서 보기 ↗` 링크, 신고하기, 본인 등록 영상 수정/삭제
  - 분류 필터 + 정렬(최신순 / 인기순(좋아요) / 조회수순), 빈 상태 안내 카드
- **🏆 인기 순위** — `📖 소설 순위` / `🎬 영상 순위` × `좋아요 TOP` / `조회수 TOP` / `종합 인기 (좋아요×3 + 조회수)`. 1~3위 금·은·동 강조 카드 + 4위 이하 리스트, 클릭 시 소설 리더 또는 영상 시청 모달 바로 열림
- **댓글** — 리더 아래 댓글 작성·조회·삭제 (작성자만 삭제)
- **신고** — 작품/영상 신고 모달(사유 선택·상세 내용) → Firestore `reports` 컬렉션에 접수
- **내 서재** — 북마크한 작품과 내가 올린 작품 모아 보기, 수정·삭제
- **안내 모달** — AI 소설가든의 운영 원칙과 Firebase 연동 안내

## 파일 구성

| 파일 | 설명 |
|---|---|
| `index.html` | 앱 본체 (GitHub Pages 첫 화면). CSS·JS·샘플 작품 데이터·Firebase 설정이 모두 안에 들어 있는 단일 HTML |
| `robots.txt` | 검색 봇 크롤링 허용 + `sitemap.xml` 위치 안내 |
| `sitemap.xml` | 사이트맵 (`https://giduklee.github.io/Ai-novel-/`, `lastmod 2026-12-22`) |
| `og-image.png` | Open Graph / Twitter Card 공유 미리보기 이미지 (1200×630) |
| `README.md` | 이 소개 문서 |
