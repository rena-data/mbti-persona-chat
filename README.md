# MBTI Persona Chat

> 대화로 MBTI를 진단하고, 내 유형/궁합 유형의 **AI 페르소나 친구**와 대화하며
> 다관점 특성 설명 + 강점 코칭까지 받는 **챗봇 서비스**.

- **상태**: MVP 구현 완료 (2026-08) / 배포 대기 (Vercel + `GEMINI_API_KEY` 설정만 남음)
- **핵심 키워드**: 챗봇(LLM) · MBTI · 이탈 방지 설계
- **스택**: React 19 (Vite) · Gemini API (서버리스 프록시로 키 보호) · Vercel

## 핵심 아이디어 (한눈에)
1. 무로그인 진입 → 챗봇과 **수다 떨듯 2지선다로 MBTI 진단** (60문항 설문 없음 = 온보딩 이탈↓, 진단 자체는 LLM 호출 0회)
2. 유형 공개(근거·확신도 투명) → **같은/궁합 유형 AI 페르소나 친구** 선택
3. 페르소나 친구와 대화하며 **원하는 관점(사회·관계·연애·일)의 특성 설명 + 강점 코칭** → 친밀도 레벨(재방문)

## 실행법

```bash
npm install
cp .env.example .env   # GEMINI_API_KEY 입력 (없으면 mock 모드로 UI 흐름 확인 가능)
npm run dev            # http://localhost:5173
npm run check          # 진단 로직·데이터·핸들러 셀프체크
npm run build          # 프로덕션 빌드
```

- API 키는 브라우저에 노출되지 않습니다. 모든 LLM 호출은 `api/chat.js`(서버리스 함수)를 거칩니다.
- 로컬 dev에서는 Vite 미들웨어가 같은 핸들러를 그대로 서빙합니다 (`vite.config.js`).
- 키가 없으면 **mock 모드**: 페르소나 대화만 모의 응답으로 바뀌고, 진단→결과→페르소나→코칭 전체 흐름을 그대로 테스트할 수 있습니다 (진단은 원래 LLM 없이 동작).

## 배포 (Vercel)

1. GitHub에 push 후 [vercel.com](https://vercel.com)에서 리포 Import (Vite 자동 인식, `api/`도 자동 배포)
2. Project Settings → Environment Variables에 `GEMINI_API_KEY` 추가
3. Deploy — 끝. (또는 `npx vercel` CLI)

## 구조

```
api/chat.js          # LLM 프록시 — 페르소나 대화 전용 (키 보호 · mock 모드 내장)
src/lib/
  questions.js       # 2지선다 골격 4문항 + 축별 여분 질문 풀 (선택지→극 매핑 고정, 총 상한 7)
  diagnosis.js       # confidence 가중 점수(선택 0.7 / '반반' 0) · 애매한 축만 꼬리질문 · 유형 도출
  personas.js        # 16유형 페르소나 + 궁합 매핑 + 시스템 프롬프트
  storage.js         # localStorage 이어가기 · 친밀도 레벨
src/components/      # ChatWindow · ProgressBar · ResultCard · PersonaPicker · AspectChips · Home 등
test/check.mjs       # assert 셀프체크 (npm run check)
```

## 문서
- [기획서](./기획서.md) — 무엇을 · 왜 · 누구를 위해 (문제·목적·타겟·기능 범위)
- [설계서](./설계서.md) — 어떻게 만들지 (핵심 루프·화면·진단 로직·정확도&신뢰도·기술)

## 한 줄 목적
주말 React 프로젝트이자, **"MBTI 서비스의 최대 이탈 지점(지루한 60문항 테스트)을 챗봇으로 없앤"** talkable AI 제품.
