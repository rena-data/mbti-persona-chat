# MBTI Persona Chat

> 지루한 60문항 설문 대신 **수다 떨듯 4~7턴의 대화로 MBTI를 진단**하고,
> 내 유형·궁합 유형의 **AI 페르소나 친구와 SSE 실시간 스트리밍 대화 + 강점 미션 코칭**을 받는 웹 서비스.

- **핵심 키워드**: Conversational MBTI · Serverless LLM Security · SSE Streaming · 4-Temperament Editorial UI · Zero-Cost Deploy
- **스택**: React 19 (Vite 6) · Vercel Serverless Functions · Gemini 2.5/2.0 (3-tier Fallback) · Vitest (64 tests) · GitHub Actions CI

---

## 주요 기능 및 아키텍처

### 1. 서버리스 보안 & 3-tier 모델 폴백 (`api/chat.js`, `vercel.json`)
- **클라이언트 시스템 프롬프트 완전 제거**: 브라우저는 `system` 문자열을 보내지 않고 `{ personaType, userType, intimacyLevel, diagnosisSummary, aspect, messages }` 구조화 필드만 전달합니다. 서버가 엄격한 allowlist 검증 후 `src/lib/personas.js`로 시스템 프롬프트를 직접 조립해 프롬프트 인젝션을 차단합니다.
- **Origin 정확 일치 검증**: `ALLOWED_ORIGIN` 설정 시 `new URL(origin).origin === allowed` 정확 일치로 prefix 우회 공격(`https://allowed.com.evil.com`)을 방어합니다.
- **인메모리 슬라이딩 윈도우 IP Rate Limiting**: 기본 `20 req / 60s` 제한 + 메시지 개별/총 길이 상한 적용 (`429 Too Many Requests` + `Retry-After`).
- **3-tier Gemini 폴백 + 스마트 로컬 폴백**: `gemini-2.5-flash` → `gemini-2.5-flash-lite` → `gemini-2.0-flash` 순으로 자동 폴백하며, API 키 미설정 또는 할당량 소진 시에도 16유형별 말투와 관점 코칭 팁을 담은 로컬 폴백 응답으로 서비스가 끊기지 않습니다.
- **구조화 JSON 로깅**: 모든 요청에 `requestId`, `personaType`, `modelUsed`, `fallbackCount`, `latencyMs`, `status`, `isMock`를 JSON 한 줄로 기록합니다.
- **SPA Rewrite 분리**: `vercel.json`에서 `/api/*` 경로를 SPA rewrite 대상에서 제외(`/((?!api/).*)`).

### 2. SSE 실시간 스트리밍 & 동적 페르소나 컨텍스트
- **SSE 스트리밍 (`stream: true`)**: Gemini `streamGenerateContent?alt=sse` 및 로컬 폴백 청크 스트리밍을 브라우저 `ReadableStream`으로 점진 렌더링합니다 (비스트리밍 JSON 응답 호환 유지).
- **동적 컨텍스트 주입**: 유저의 실제 진단 근거 요약(`diagnosisSummary`), `Lv.1~Lv.5` 친밀도별 말투 규칙, 16유형별 2줄 few-shot 말투 예시를 서버 프롬프트에 동적으로 주입합니다.
- **친구별 대화 히스토리 분리**: `personaMessagesByType` 맵으로 페르소나를 전환해도 이전 친구와의 대화가 덮어쓰이지 않습니다.
- **안전한 에러 복구**: 요청 실패 시 친밀도(`intimacyTurns`)를 증가시키지 않고, 에러 배너 + 1클릭 **다시 시도** 버튼을 제공합니다.

### 3. 진단 엔진 & 강점 미션 트래커
- **확신도 정규화 (55~100%)**: 명확한 답변이 70%에 막히던 기존 산식을 개선해 `85~100%` 범위로 정규화했습니다.
- **동점(`score === 0`) 편향 제거**: 전부 반반 선택 시 `ESTJ`로 고정되던 편향을 제거하고 `uncertainAxes` 추적 + 시드 기반 균형 분기를 적용했습니다.
- **이전 질문 되돌리기(Undo) & 타이머 정리**: 진단 중 이전 질문으로 되돌아갈 수 있으며, 언마운트 시 `setTimeout`을 안전하게 정리합니다.
- **내 강점 미션 트래커**: 관점 칩(`사회생활`, `인간관계`, `연애`, `일·공부`) 코칭 응답의 실천 팁을 자동 파싱해 홈 화면 체크리스트(`localStorage`)에 저장·관리합니다.

### 4. Editorial UI & 관측성 (Observability)
- **Pretendard + 4기질(NT/NF/SJ/SP) 컬러 테마 + 라이트/다크 토글 + 데스크톱 2컬럼 레이아웃**.
- **16유형 커스텀 기하학 SVG 엠블럼** (`PersonaEmblem.jsx`).
- **양극 스펙트럼 바 (`E ◀━━●━━▶ I`) + HTML5 Canvas PNG 공유 카드 다운로드 (`$0`)**.
- **퍼널 이벤트 트래커 & `?debug=1` 인스펙터**: `intro → diagnosis_start → result → persona_pick → first_turn → lv2` 퍼널과 최근 API 메타데이터를 실시간 확인합니다.

---

## 로컬 실행 & 테스트

```bash
npm install
cp .env.example .env   # GEMINI_API_KEY 입력 (없으면 스마트 로컬 폴백 모드로 전체 흐름 체험 가능)
npm run dev            # http://localhost:5173 (로컬 Vite 미들웨어가 /api/chat SSE까지 그대로 서빙)
npm test               # Vitest 64개 단위·보안·스트리밍·마이그레이션 테스트
npm run check          # 핵심 무결성 셀프체크
npm run build          # 프로덕션 빌드 검증
```

> 디버그 인스펙터 확인: `http://localhost:5173/?debug=1`

---

## Vercel `$0` 배포 가이드

1. GitHub 리포지토리를 [Vercel](https://vercel.com)에 Import합니다 (Vite + `api/` 서버리스 함수 자동 인식).
2. **Settings → Environment Variables**에 아래 값을 추가합니다:
   - `GEMINI_API_KEY`: Google AI Studio 무료 티어 API 키 (미설정 시에도 스마트 로컬 폴백으로 정상 동작)
   - `ALLOWED_ORIGIN` (권장): 배포된 프로덕션 도메인 (예: `https://mbti-persona-chat.vercel.app`)
3. **Deploy** 클릭 — 추가 인프라 없이 `$0`로 운영됩니다.

---

## 프로젝트 구조

```text
api/
  chat.js               # 보안 검증 · Origin 체크 · IP Rate Limit · 3-tier 폴백 · SSE 스트리밍 · JSON 로깅
src/
  lib/
    questions.js        # 골격 4문항 + 여분 풀 8문항 (2지선다, 상한 7문항)
    diagnosis.js        # 정규화 확신도(55~100%) · 동점 편향 제거 · 양극 스펙트럼 좌표
    personas.js         # 16유형 페르소나 · 4기질 테마 · 2줄 few-shot · Lv.1~5 규칙 · 로컬 폴백
    api.js              # SSE ReadableStream 클라이언트 · JSON 호환
    storage.js          # localStorage v3 스키마 · v2 자동 마이그레이션 · 친구별 히스토리 분리
    missions.js         # 코칭 응답 실천 팁 파서 & 미션 병합
    analytics.js        # 퍼널 이벤트 트래커
    shareCard.js        # HTML5 Canvas PNG 결과 카드 생성기 ($0)
  components/           # PersonaEmblem · DiagnosisScreen · ResultCard · PersonaPicker · PersonaChatScreen · Home · ChatWindow · DebugDrawer
tests/                  # Vitest 64개 테스트 (보안 · 진단 · 페르소나 · SSE 클라이언트 · 스토리지/미션/퍼널)
.github/workflows/ci.yml # GitHub Actions CI (npm test && npm run check && npm run build)
```
