# AI 소설가든

**AI와 함께 쓴 이야기를 숨기지 않고 나누는 웹소설 공유·열람 플랫폼 (MVP v0.2)**

판타지부터 미스터리까지, AI로 쓰든 AI와 함께 쓰든 당당하게 올리고 편안하게 읽는 곳입니다.
모든 작품에 AI 활용 방식(AI로 씀 / AI 보조 / 직접 창작)을 투명하게 표기합니다.

- 주소: https://giduklee.github.io/Ai-novel-/
- 파일 하나(`index.html`)로 동작하는 모바일·PC용 단일 HTML 웹입니다. GitHub Pages에서 열리며, Firebase(무료 Spark 플랜)의 **Anonymity Auth + Cloud Firestore**로 모든 방문자가 올린 글과 댓글을 실시간으로 함께 봅니다.

> **저장 방식 안내 (v0.2 — Firebase Firestore 연동 완료)**
> - **작품·회차·좋아요·조회수·댓글**은 Firebase 프로젝트 `ai-novel-garden`의 Cloud Firestore(서울 리전 `asia-northeast3`)에 실시간 저장됩니다. 방문자는 익명 로그인으로 자동 연결되어, 회원가입 없이도 글을 올리고 본인의 글·댓글을 수정/삭제할 수 있습니다.
> - **신고 내역**은 Firestore `reports` 컬렉션으로 접수됩니다. 이 컬렉션은 쓰기(접수)만 허용하고 읽기는 막아 두어 운영자(콘솔 관리자)만 열람합니다. 내가 접수한 내역은 이 기기의 ‘신고 내역’ 탭에 남습니다.
> - **북마크(내 서재)·글자 크기·테마(화이트/세피아/다크)** 같은 개인 설정은 이 기기 브라우저(`localStorage`)에만 저장됩니다.
> - 인터넷 연결이 끊기거나 Firebase 연결에 실패하면 자동으로 **오프라인 저장 모드**로 전환되어 같은 기능이 이 기기(`localStorage`)에서 계속 동작합니다.
> - 첫 방문 시 Firestore가 비어 있으면 샘플 작품 6편(고정 ID `sample-1`~`sample-6`)이 자동으로 1회 시딩됩니다.

## Firebase 구성

| 항목 | 값 |
|---|---|
| 프로젝트 | `ai-novel-garden` (Spark 무료 플랜 · Google Analytics 미사용) |
| 웹 앱 | `ai-novel-web` (호스팅 미사용 — GitHub Pages 배포) |
| Authentication | 익명(Anonymous) 로그인 사용, 승인된 도메인에 `giduklee.github.io` 추가 |
| Cloud Firestore | `(default)` · 위치 `asia-northeast3` (서울) · 프로덕션 모드 |
| SDK | Firebase JS SDK modular CDN `10.14.1` (`firebase-app`, `firebase-auth`, `firebase-firestore`) |

### Firestore 보안 규칙 요약

- `novels/{novelId}` — 읽기 누구나(`true`), 생성은 로그인 사용자 본인(`authorUid == request.auth.uid`)만 허용하고 필드·길이 검증.
  수정은 ⓐ 작가 본인(`authorUid` 유지) 또는 ⓑ `likes` ±1만, ⓒ `views` +1만 허용. 삭제는 작가 본인만.
- `novels/{novelId}/comments/{commentId}` — 읽기 누구나, 생성은 로그인 사용자(작성자 uid), 수정 불가, 삭제는 댓글 작성자만.
- `reports/{reportId}` — 생성(접수)은 로그인 사용자만, 읽기·수정·삭제는 모두 불가(운영자 콘솔 전용).
- `videos/{videoId}` — 다음 단계용(AI 드라마·영화 유튜브 임베드): 읽기 누구나, 생성은 로그인 사용자, 수정은 작성자 또는 `likes`/`views`만, 삭제는 작성자만.
- 그 밖의 모든 경로는 읽기·쓰기 거부.

## 주요 기능

- **실시간 공용 서재** — 모든 방문자가 올린 작품·댓글·좋아요·조회수가 Firestore에서 실시간 동기화 (`☁️ 실시간 공용 저장 중` 배지 표시, 실패 시 `📴 오프라인 저장 모드` 자동 폴백)
- **샘플 작품 6편 12화** — 작품마다 2화씩 들어 있어 바로 읽어 볼 수 있습니다. (Firestore 첫 연결 시 고정 ID로 1회 시딩)
- **둘러보기** — 제목·작가·태그 검색, 장르 필터, AI 활용 구분 필터, 최신순·인기순(좋아요)·조회수순 정렬
- **리더(읽기 화면)** — 글자 크기 4단계(작게·보통·크게·아주 크게), 배경 테마 화이트·세피아·다크, 회차 이동, 좋아요·북마크·신고
- **글 올리기** — 새 작품 올리기 모달: 제목·작가·장르, AI 활용 방식과 사용한 AI 도구 표기, 태그, 한 줄 소개, 회차 추가
- **댓글** — 리더 아래 댓글 작성·조회·삭제 (작성자만 삭제)
- **신고** — 작품 신고 모달(사유 선택·상세 내용) → Firestore `reports` 컬렉션에 접수
- **내 서재** — 북마크한 작품과 내가 올린 작품 모아 보기, 수정·삭제
- **안내 모달** — AI 소설가든의 운영 원칙과 Firebase 연동 안내

## 파일 구성

| 파일 | 설명 |
|---|---|
| `index.html` | 앱 본체 (GitHub Pages 첫 화면). CSS·JS·샘플 작품 데이터·Firebase 설정이 모두 안에 들어 있는 단일 HTML |
| `README.md` | 이 소개 문서 |
