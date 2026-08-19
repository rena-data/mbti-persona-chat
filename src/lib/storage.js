// localStorage 이어가기 — 설계서 §6 (무로그인 재방문)

const KEY = 'mbti-persona-chat/v2' // v2: 진단이 선택형으로 바뀌어 v1 진행 상태와 비호환

export const initialState = {
  phase: 'intro', // intro | diagnosis | result | personaPick | personaChat | home
  diagMessages: [], // [{role:'bot'|'user', text}]
  askedIds: [],
  answers: [], // [{questionId, axis, answer, pole, confidence, reason}]
  scores: { EI: 0, SN: 0, TF: 0, JP: 0 },
  mbti: null,
  persona: null, // {type, kind: 'same'|'match'}
  personaMessages: [], // [{role:'user'|'model', text}]
  intimacyTurns: 0,
  aspectHistory: [], // 최근 코칭 받은 관점 (최대 5개)
}

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return { ...initialState }
    return { ...initialState, ...JSON.parse(raw) }
  } catch {
    return { ...initialState }
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* 저장 실패는 치명적이지 않음 (시크릿 모드 등) */
  }
}

export function resetState() {
  localStorage.removeItem(KEY)
  return { ...initialState }
}

// 친밀도: 유저 발화 6턴마다 1레벨 (Lv1부터)
export function intimacyLevel(turns) {
  return Math.floor(turns / 6) + 1
}

export const LEVEL_NAMES = ['어색한 사이', '말 트는 중', '편한 친구', '단짝', '소울메이트']

export function levelName(level) {
  return LEVEL_NAMES[Math.min(level - 1, LEVEL_NAMES.length - 1)]
}
