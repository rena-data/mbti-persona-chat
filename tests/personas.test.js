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

  it('스마트 로컬 폴백이 관점별 실천 팁 불릿과 페르소나 말투를 포함한다', () => {
    for (const aspect of ASPECTS) {
      const reply = buildLocalFallbackReply({
        personaType: 'INTJ',
        userType: 'ENFP',
        intimacyLevel: 2,
        aspect,
      })
      expect(reply).toContain(PERSONAS.INTJ.samples[0])
      expect(reply).toContain(`「${aspect}」`)
      expect(reply.split('• ').length - 1).toBe(2)
    }
  })

  it.each(VALID_MBTI_TYPES)('16유형 개별 시스템 프롬프트 생성 검증 (%s)', (type) => {
    const sys = buildPersonaSystem(type, MATCH[type], 2)
    expect(sys).toContain(type)
    expect(sys).toContain(PERSONAS[type].name)
    expect(sys).toContain(PERSONAS[type].samples[0])
    expect(sys).toContain(PERSONAS[type].samples[1])
  })
})
