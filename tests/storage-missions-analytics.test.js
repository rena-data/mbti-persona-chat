import { describe, it, expect, beforeEach } from 'vitest'
import {
  STORAGE_KEY,
  migrateState,
  getPersonaMessages,
  loadState,
  saveState,
  resetState,
  intimacyLevel,
  turnsToNextLevel,
  levelName,
} from '../src/lib/storage.js'
import { extractMissionTips, mergeMissions } from '../src/lib/missions.js'
import { trackEvent, getEvents, clearEvents, getFunnelSummary, FUNNEL_STEPS } from '../src/lib/analytics.js'

function createMemoryStorage() {
  const store = new Map()
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  }
}

describe('storage 마이그레이션 & 친구별 히스토리 분리', () => {
  beforeEach(() => {
    globalThis.localStorage = createMemoryStorage()
  })

  it('v2 레거시 저장 데이터를 v3 personaMessagesByType으로 손실 없이 마이그레이션한다', () => {
    const legacy = {
      phase: 'home',
      mbti: 'ENFP',
      persona: { type: 'INFJ', kind: 'match' },
      personaMessages: [
        { role: 'model', text: '안녕!' },
        { role: 'user', text: '반가워' },
      ],
      intimacyTurns: 7,
    }
    globalThis.localStorage.setItem('mbti-persona-chat/v2', JSON.stringify(legacy))

    const loaded = loadState()
    expect(loaded.mbti).toBe('ENFP')
    expect(loaded.personaMessagesByType.INFJ).toHaveLength(2)
    expect(getPersonaMessages(loaded, 'INFJ')).toHaveLength(2)
    expect(loaded.missions).toEqual([])
    expect(loaded.sessionSeed).toBeTruthy()
  })

  it('친구를 전환해도 이전 친구의 대화 히스토리가 덮어쓰이지 않는다', () => {
    const state = migrateState({
      mbti: 'INTJ',
      persona: { type: 'INTJ', kind: 'same' },
      personaMessagesByType: {
        INTJ: [{ role: 'user', text: '이안이랑 대화' }],
        ENTP: [{ role: 'user', text: '결이랑 대화' }],
      },
    })
    expect(getPersonaMessages(state, 'INTJ')[0].text).toBe('이안이랑 대화')
    expect(getPersonaMessages(state, 'ENTP')[0].text).toBe('결이랑 대화')
    expect(getPersonaMessages(state, 'ESFP')).toEqual([])
  })

  it('saveState / resetState가 테마를 유지하며 초기화한다', () => {
    const s = migrateState({ mbti: 'ISFP', theme: 'dark', intimacyTurns: 12 })
    saveState(s)
    expect(globalThis.localStorage.getItem(STORAGE_KEY)).toContain('ISFP')
    const reset = resetState('dark')
    expect(reset.mbti).toBeNull()
    expect(reset.theme).toBe('dark')
  })

  it('친밀도 레벨과 다음 레벨 잔여 턴 계산 (Lv.1~Lv.5 상한)', () => {
    expect(intimacyLevel(0)).toBe(1)
    expect(turnsToNextLevel(0)).toBe(6)
    expect(intimacyLevel(5)).toBe(1)
    expect(turnsToNextLevel(5)).toBe(1)
    expect(intimacyLevel(6)).toBe(2)
    expect(levelName(2)).toBe('말 트는 중')
    expect(intimacyLevel(24)).toBe(5)
    expect(intimacyLevel(99)).toBe(5)
    expect(turnsToNextLevel(99)).toBe(0)
    expect(levelName(5)).toBe('소울메이트')
  })
})

describe('강점 미션 파서 & 트래커 병합', () => {
  it('불릿/번호/이모지 형식의 코칭 팁을 최대 3개까지 추출한다', () => {
    const reply = [
      'ENFP는 아이디어가 넘치는 편이야.',
      '• 큰 과제를 25분 단위의 아주 작은 첫 단계로 쪼개보기',
      '2. 마감 24시간 전을 나만의 데드라인으로 걸어두기',
      '💡 실천 팁: 하루 끝에 잘한 일 1줄 기록하기',
      '• 네 번째 팁은 상한으로 제외됨',
    ].join('\n')

    const tips = extractMissionTips(reply, '일·공부', 'INTJ')
    expect(tips).toHaveLength(3)
    expect(tips[0].aspect).toBe('일·공부')
    expect(tips[0].personaType).toBe('INTJ')
    expect(tips[0].done).toBe(false)
    expect(tips[2].text).toBe('하루 끝에 잘한 일 1줄 기록하기')
  })

  it('mergeMissions가 중복 미션을 걸러내고 최신순으로 병합한다', () => {
    const existing = [{ id: '1', text: '하루 15분 혼자 충전하기', done: true }]
    const incoming = [
      { id: '2', text: '하루 15분 혼자 충전하기', done: false },
      { id: '3', text: '핵심 의견 2줄 메모하기', done: false },
    ]
    const { missions, addedCount } = mergeMissions(existing, incoming)
    expect(addedCount).toBe(1)
    expect(missions).toHaveLength(2)
    expect(missions[0].text).toBe('핵심 의견 2줄 메모하기')
    expect(missions[1].done).toBe(true)
  })
})

describe('퍼널 이벤트 트래커 (analytics.js)', () => {
  beforeEach(() => {
    globalThis.localStorage = createMemoryStorage()
    clearEvents()
  })

  it('핵심 퍼널 이벤트를 기록하고 요약 및 초기화를 지원한다', () => {
    trackEvent('intro')
    trackEvent('diagnosis_start')
    trackEvent('result', { mbti: 'ENFP' })
    trackEvent('persona_pick', { personaType: 'INFJ' })
    trackEvent('first_turn')

    const events = getEvents()
    expect(events).toHaveLength(5)

    const summary = getFunnelSummary()
    expect(summary).toHaveLength(FUNNEL_STEPS.length)
    expect(summary.find((s) => s.step === 'result').reached).toBe(true)
    expect(summary.find((s) => s.step === 'lv2').reached).toBe(false)

    clearEvents()
    expect(getEvents()).toEqual([])
  })
})
