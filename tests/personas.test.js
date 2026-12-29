import { describe, it, expect } from 'vitest'
import {
  PERSONAS,
  MATCH,
  ASPECTS,
  INTIMACY_RULES,
  TEMPERAMENTS,
  VALID_MBTI_TYPES,
  getTemperamentKey,
  getTemperament,
  summarizeDiagnosis,
  buildPersonaSystem,
  buildLocalFallbackReply,
  classifyMessageIntent,
} from '../src/lib/personas.js'

describe('16유형 페르소나 데이터 & 4기질 매핑 무결성', () => {
  it('16유형 모두 이름·이모지·vibe·blurb·2줄 few-shot samples를 가진다', () => {
    expect(VALID_MBTI_TYPES).toHaveLength(16)
    for (const type of VALID_MBTI_TYPES) {
      const p = PERSONAS[type]
      expect(p.name.length).toBeGreaterThanOrEqual(1)
      expect(p.vibe.length).toBeGreaterThan(10)
      expect(p.blurb.length).toBeGreaterThan(10)
      expect(Array.isArray(p.samples)).toBe(true)
      expect(p.samples).toHaveLength(2)
      expect(p.samples[0].length).toBeGreaterThan(10)
      expect(p.samples[1].length).toBeGreaterThan(10)
    }
  })

  it('궁합 매핑(MATCH)이 16유형 전체에 대해 대칭이다', () => {
    expect(Object.keys(MATCH)).toHaveLength(16)
    for (const [t, m] of Object.entries(MATCH)) {
      expect(PERSONAS[m]).toBeDefined()
      expect(MATCH[m]).toBe(t)
    }
  })

  it('4기질(NT/NF/SJ/SP) 매핑이 16유형을 정확히 4개씩 분류한다', () => {
    const buckets = { nt: [], nf: [], sj: [], sp: [] }
    for (const type of VALID_MBTI_TYPES) {
      const k = getTemperamentKey(type)
      buckets[k].push(type)
      expect(TEMPERAMENTS[k]).toBeDefined()
    }
    expect(buckets.nt.sort()).toEqual(['ENTJ', 'ENTP', 'INTJ', 'INTP'])
    expect(buckets.nf.sort()).toEqual(['ENFJ', 'ENFP', 'INFJ', 'INFP'])
    expect(buckets.sj.sort()).toEqual(['ESFJ', 'ESTJ', 'ISFJ', 'ISTJ'])
    expect(buckets.sp.sort()).toEqual(['ESFP', 'ESTP', 'ISFP', 'ISTP'])
    expect(getTemperament('INVALID').code).toBe('NT')
  })
})

describe('동적 페르소나 시스템 프롬프트 조립', () => {
  it('Lv.1~Lv.5 친밀도 규칙이 모두 존재하고 시스템 프롬프트에 반영된다', () => {
    for (let lv = 1; lv <= 5; lv++) {
      expect(INTIMACY_RULES[lv]).toBeTruthy()
      const sys = buildPersonaSystem('ENFP', 'INTJ', lv)
      expect(sys).toContain(`Lv.${lv}`)
      expect(sys).toContain(INTIMACY_RULES[lv])
    }
  })

  it('2줄 few-shot 말투 예시와 진단 요약(diagnosisSummary), 관점(aspect) 지시가 포함된다', () => {
    const summary = summarizeDiagnosis([
      { axis: 'EI', pole: 'I', answer: '혼자 충전하는 편' },
      { axis: 'SN', pole: 'N', answer: '상상을 자주 해' },
    ])
    expect(summary).toContain('EI(I 경향)')
    const sys = buildPersonaSystem('INFJ', 'INFP', 3, {
      diagnosisSummary: summary,
      aspect: '연애',
    })
    expect(sys).toContain(PERSONAS.INFJ.samples[0])
    expect(sys).toContain(PERSONAS.INFJ.samples[1])
    expect(sys).toContain('혼자 충전하는 편')
    expect(sys).toContain('「연애」')
  })

  it('잘못된 유형 전달 시 예외를 던진다', () => {
    expect(() => buildPersonaSystem('NOPE', 'ENFP', 1)).toThrow()
    expect(() => buildPersonaSystem('ENFP', 'NOPE', 1)).toThrow()
  })

  it('스마트 로컬 폴백이 4개 관점마다 서로 다른 자연스러운 오프너와 실천 팁 2개를 반환한다', () => {
    const openers = new Set()
    for (const aspect of ASPECTS) {
      const reply = buildLocalFallbackReply({
        personaType: 'INTJ',
        userType: 'ENFP',
        intimacyLevel: 2,
        aspect,
      })
      const firstLine = reply.split('\n')[0]
      openers.add(firstLine)
      expect(firstLine).toContain('ENFP')
      expect(reply.split('• ').length - 1).toBe(2)
    }
    expect(openers.size).toBe(4)
  })

  it('의도 분류기(classifyMessageIntent)가 감정·관계·연애·일·결정·일반 대화를 정확히 분류한다', () => {
    expect(classifyMessageIntent('오늘 회사에서 너무 짜증나고 스트레스 받아')).toBe('emotion')
    expect(classifyMessageIntent('썸 타는 사람이 연락이 뜸해졌어')).toBe('romance')
    expect(classifyMessageIntent('친한 동료랑 소통이 자꾸 어긋나서 고민이야')).toBe('interpersonal')
    expect(classifyMessageIntent('이직 준비하면서 포트폴리오 계획을 세우고 있어')).toBe('work')
    expect(classifyMessageIntent('두 가지 선택지 중에 어떻게 결정하면 좋을까?')).toBe('decision')
    expect(classifyMessageIntent('오늘 날씨 진짜 좋다')).toBe('general')
  })

  it('연속된 자유 대화 턴에서 동일한 템플릿 문장을 반복하지 않는다', () => {
    const msgs = [
      '오늘 너무 답답하고 짜증나',
      '팀장이랑 소통이 잘 안 돼서 스트레스야',
      '이직을 해야 할지 고민이야',
      '어떻게 선택하는 게 좋을까?',
    ]
    const replies = msgs.map((lastUserMessage, turnIndex) =>
      buildLocalFallbackReply({
        personaType: 'ENTP',
        userType: 'INTJ',
        intimacyLevel: 1 + turnIndex,
        lastUserMessage,
        turnIndex,
      })
    )
    expect(new Set(replies).size).toBe(4)
    for (const r of replies) {
      expect(r).not.toContain('이 얘기 듣고 딱 떠올랐어')
      expect(r).not.toContain('잠깐 반론 하나만 던져볼게')
    }
  })

  it('같은 메시지를 연속으로 보내도 turnIndex에 따라 다른 변형 응답을 반환한다', () => {
    const r0 = buildLocalFallbackReply({
      personaType: 'ENFP',
      userType: 'INFJ',
      intimacyLevel: 2,
      lastUserMessage: '요즘 너무 지치고 힘들어',
      turnIndex: 0,
    })
    const r1 = buildLocalFallbackReply({
      personaType: 'ENFP',
      userType: 'INFJ',
      intimacyLevel: 2,
      lastUserMessage: '요즘 너무 지치고 힘들어',
      turnIndex: 1,
    })
    expect(r0).not.toBe(r1)
  })

  it.each(VALID_MBTI_TYPES)('16유형 개별 시스템 프롬프트 생성 검증 (%s)', (type) => {
    const sys = buildPersonaSystem(type, MATCH[type], 2)
    expect(sys).toContain(type)
    expect(sys).toContain(PERSONAS[type].name)
    expect(sys).toContain(PERSONAS[type].samples[0])
    expect(sys).toContain(PERSONAS[type].samples[1])
  })
})
