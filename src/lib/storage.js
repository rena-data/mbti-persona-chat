// localStorage 이어가기 + 친구별 대화 히스토리 분리 + 강점 미션 + 테마 + v2 마이그레이션

export const STORAGE_KEY = 'mbti-persona-chat/v3'
const LEGACY_V2_KEY = 'mbti-persona-chat/v2'

export function createSessionSeed() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

export const initialState = {
  phase: 'intro', // intro | diagnosis | result | compatibility | personaPick | personaChat | home
  diagMessages: [], // [{role:'bot'|'user', text}]
  askedIds: [],
  answers: [], // [{questionId, axis, answer, pole, confidence, reason}]
  scores: { EI: 0, SN: 0, TF: 0, JP: 0 },
  uncertainAxes: [],
  mbti: null,
  invitedPartnerType: null, // ?pair=XXXX 로 초대받은 친구의 MBTI
  invitedFromName: '', // ?from=이름 (선택)
  compatPartnerType: null, // 궁합 리포트에서 비교 중인 상대 MBTI
  compatPrimaryType: null, // ?pair=AAAA-BBBB 직링크 시 좌측 유형 오버라이드
  persona: null, // {type, kind: 'same'|'match'|'free'}
  personaMessages: [], // 현재 선택된 페르소나의 메시지 (하위 호환)
  personaMessagesByType: {}, // { [personaType]: [{role:'user'|'model', text}] }
  intimacyTurns: 0,
  aspectHistory: [], // 최근 코칭 받은 관점 (최대 5개)
  missions: [], // [{id, aspect, personaType, text, done, createdAt}]
  theme: 'light', // 'light' | 'dark'
  sessionSeed: '',
}

export function migrateState(rawState) {
  const merged = {
    ...initialState,
    ...(rawState && typeof rawState === 'object' ? rawState : {}),
  }
  const byType =
    merged.personaMessagesByType && typeof merged.personaMessagesByType === 'object'
      ? { ...merged.personaMessagesByType }
      : {}

  // v2 호환: personaMessages가 있고 byType[persona.type]이 비어 있으면 이관
  if (merged.persona?.type && Array.isArray(merged.personaMessages) && merged.personaMessages.length > 0) {
    if (!Array.isArray(byType[merged.persona.type]) || byType[merged.persona.type].length === 0) {
      byType[merged.persona.type] = merged.personaMessages
    }
  }
  merged.personaMessagesByType = byType
  if (merged.persona?.type && Array.isArray(byType[merged.persona.type])) {
    merged.personaMessages = byType[merged.persona.type]
  }
  if (!Array.isArray(merged.missions)) merged.missions = []
  if (!Array.isArray(merged.uncertainAxes)) merged.uncertainAxes = []
  if (merged.theme !== 'dark' && merged.theme !== 'light') merged.theme = 'light'
  if (!merged.sessionSeed) merged.sessionSeed = createSessionSeed()
  return merged
}

export function getPersonaMessages(state, personaType) {
  const type = personaType || state?.persona?.type
  if (!type) return []
  const byType = state?.personaMessagesByType
  if (byType && Array.isArray(byType[type])) return byType[type]
  if (state?.persona?.type === type && Array.isArray(state.personaMessages)) return state.personaMessages
  return []
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_V2_KEY)
    if (!raw) return migrateState({})
    return migrateState(JSON.parse(raw))
  } catch {
    return migrateState({})
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    /* 저장 실패는 치명적이지 않음 (시크릿 모드 등) */
  }
}

export function resetState(preserveTheme = 'light') {
  try {
    localStorage.removeItem(STORAGE_KEY)
    localStorage.removeItem(LEGACY_V2_KEY)
  } catch {
    /* ignore */
  }
  return migrateState({ theme: preserveTheme })
}

// 친밀도: 유저 발화 6턴마다 1레벨 (Lv1~Lv5)
export function intimacyLevel(turns) {
  return Math.min(5, Math.floor(Math.max(0, turns) / 6) + 1)
}

export function turnsToNextLevel(turns) {
  const lv = intimacyLevel(turns)
  if (lv >= 5) return 0
  return lv * 6 - Math.max(0, turns)
}

export const LEVEL_NAMES = ['어색한 사이', '말 트는 중', '편한 친구', '단짝', '소울메이트']

export function levelName(level) {
  const idx = Math.max(0, Math.min(level - 1, LEVEL_NAMES.length - 1))
  return LEVEL_NAMES[idx]
}
