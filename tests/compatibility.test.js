import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { MATCH, PERSONAS, VALID_MBTI_TYPES } from '../src/lib/personas.js'
import {
  isValidMbti,
  normalizeMbti,
  parsePairParams,
  buildInviteUrl,
  buildPairReportUrl,
  analyzeCompatibility,
  buildDeterministicDualTalk,
  buildDualTalkPrompt,
  parseDualTalkResponse,
} from '../src/lib/compatibility.js'
import handler, { resetRateLimit } from '../api/chat.js'

function createMockRes() {
  const headers = {}
  let statusCode = 200
  let jsonBody = null
  return {
    get statusCode() {
      return statusCode
    },
    headers,
    get jsonBody() {
      return jsonBody
    },
    setHeader(k, v) {
      headers[k.toLowerCase()] = v
    },
    status(c) {
      statusCode = c
      return this
    },
    json(obj) {
      jsonBody = obj
      return this
    },
  }
}

describe('compatibility.js — 16×16 전 조합 대칭성, 점수 범위, 시너지/마찰 구조', () => {
  it('256개 모든 MBTI 조합의 점수가 62~98 범위이고 A-B / B-A가 완전히 대칭이다', () => {
    for (const a of VALID_MBTI_TYPES) {
      for (const b of VALID_MBTI_TYPES) {
        const ab = analyzeCompatibility(a, b)
        const ba = analyzeCompatibility(b, a)

        expect(ab.score).toBeGreaterThanOrEqual(62)
        expect(ab.score).toBeLessThanOrEqual(98)
        expect(Number.isInteger(ab.score)).toBe(true)

        expect(ab.score).toBe(ba.score)
        expect(ab.archetype).toBe(ba.archetype)
        expect(ab.temperamentSubtitle).toBe(ba.temperamentSubtitle)
        expect(ab.isBestMatch).toBe(ba.isBestMatch)
        expect(ab.isSameType).toBe(ba.isSameType)

        expect(ab.synergies).toHaveLength(3)
        for (const s of ab.synergies) {
          expect(s.title.length).toBeGreaterThan(4)
          expect(s.detail.length).toBeGreaterThan(10)
        }

        expect(ab.frictions).toHaveLength(2)
        for (const f of ab.frictions) {
          expect(f.point.length).toBeGreaterThan(4)
          expect(f.tip.length).toBeGreaterThan(10)
        }
      }
    }
  })

  it('공식 추천 짝꿍(MATCH) 조합은 최상위 점수(94~98)와 isBestMatch=true를 반환한다', () => {
    for (const [a, b] of Object.entries(MATCH)) {
      const report = analyzeCompatibility(a, b)
      expect(report.isBestMatch).toBe(true)
      expect(report.score).toBeGreaterThanOrEqual(94)
      expect(report.score).toBeLessThanOrEqual(98)
    }
  })

  it('동일 유형 조합은 isSameType=true와 거울 소울 트윈 아키타입을 반환한다', () => {
    for (const t of VALID_MBTI_TYPES) {
      const report = analyzeCompatibility(t, t)
      expect(report.isSameType).toBe(true)
      expect(report.score).toBeGreaterThanOrEqual(86)
      expect(report.archetype).toContain('소울 트윈')
    }
  })

  it('유효하지 않은 MBTI 입력은 isValidMbti=false 및 analyzeCompatibility 예외로 차단한다', () => {
    expect(isValidMbti('INTJ')).toBe(true)
    expect(isValidMbti('enfp')).toBe(true)
    expect(isValidMbti('XXXX')).toBe(false)
    expect(isValidMbti('')).toBe(false)
    expect(isValidMbti(null)).toBe(false)
    expect(normalizeMbti(' infp ')).toBe('INFP')
    expect(normalizeMbti('INVALID')).toBeNull()

    expect(() => analyzeCompatibility('XXXX', 'INTJ')).toThrow(/invalid/i)
    expect(() => analyzeCompatibility('INTJ', 'HACK')).toThrow(/invalid/i)
  })
})

describe('URL 파라미터 파싱(?pair=...) 및 링크 빌더', () => {
  it('단일 초대 링크(?pair=INTJ, ?pair=enfp&from=지민)를 정확히 파싱한다', () => {
    expect(parsePairParams('?pair=INTJ')).toEqual({
      mode: 'invite',
      partnerType: 'INTJ',
      pairTypes: null,
      fromName: '',
    })

    expect(parsePairParams('?pair=enfp&from=%EC%A7%80%EB%AF%BC')).toEqual({
      mode: 'invite',
      partnerType: 'ENFP',
      pairTypes: null,
      fromName: '지민',
    })
  })

  it('2인 직링크(?pair=INTJ-ENFP)를 정확히 파싱한다', () => {
    expect(parsePairParams('?pair=INTJ-ENFP')).toEqual({
      mode: 'pair',
      partnerType: 'INTJ',
      pairTypes: ['INTJ', 'ENFP'],
      fromName: '',
    })

    expect(parsePairParams('pair=infj-entp&from=민수')).toEqual({
      mode: 'pair',
      partnerType: 'INFJ',
      pairTypes: ['INFJ', 'ENTP'],
      fromName: '민수',
    })
  })

  it('유효하지 않은 pair 파라미터는 안전하게 무시(empty 반환)한다', () => {
    const empty = { mode: null, partnerType: null, pairTypes: null, fromName: '' }
    expect(parsePairParams('')).toEqual(empty)
    expect(parsePairParams('?foo=bar')).toEqual(empty)
    expect(parsePairParams('?pair=XXXX')).toEqual(empty)
    expect(parsePairParams('?pair=INTJ-XXXX')).toEqual(empty)
    expect(parsePairParams('?pair=INTJ-ENFP-ISTP')).toEqual(empty)
    expect(parsePairParams(null)).toEqual(empty)
  })

  it('from 이름은 특수문자(<, >) 제거 및 20자 제한으로 sanitize 된다', () => {
    const res = parsePairParams('?pair=INTJ&from=<script>아주긴이름테스트용문자열입니다12345</script>')
    expect(res.fromName).not.toContain('<')
    expect(res.fromName).not.toContain('>')
    expect(res.fromName.length).toBeLessThanOrEqual(20)
  })

  it('buildInviteUrl / buildPairReportUrl 생성 및 유효성 검증', () => {
    expect(buildInviteUrl('https://mbti.example.com/', 'intj')).toBe('https://mbti.example.com/?pair=INTJ')
    expect(buildInviteUrl('https://mbti.example.com', 'ENFP', '유즈')).toBe(
      'https://mbti.example.com/?pair=ENFP&from=%EC%9C%A0%EC%A6%88'
    )
    expect(buildPairReportUrl('https://mbti.example.com/', 'intj', 'enfp')).toBe(
      'https://mbti.example.com/?pair=INTJ-ENFP'
    )
    expect(() => buildInviteUrl('https://mbti.example.com', 'NOPE')).toThrow()
    expect(() => buildPairReportUrl('https://mbti.example.com', 'INTJ', 'NOPE')).toThrow()
  })
})

describe('듀얼 AI 페르소나 케미 토크 생성 & API 통합', () => {
  const origEnv = { ...process.env }
  let logSpy

  beforeEach(() => {
    resetRateLimit()
    delete process.env.GEMINI_API_KEY
    delete process.env.ALLOWED_ORIGIN
    logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
  })

  afterEach(() => {
    logSpy.mockRestore()
    process.env = { ...origEnv }
  })

  it('모든 16×16 조합에 대해 A→B→A→B 4턴 듀얼 토크를 결정적으로 생성한다', () => {
    for (const a of VALID_MBTI_TYPES) {
      for (const b of VALID_MBTI_TYPES) {
        const turns = buildDeterministicDualTalk(a, b)
        expect(turns).toHaveLength(4)
        expect(turns.map((t) => t.speaker)).toEqual([a, b, a, b])
        expect(turns[0].name).toBe(PERSONAS[a].name)
        expect(turns[1].name).toBe(PERSONAS[b].name)
        for (const t of turns) {
          expect(t.text.length).toBeGreaterThan(15)
        }
      }
    }
  })

  it('buildDualTalkPrompt 와 parseDualTalkResponse가 정상 JSON 및 코드펜스 JSON을 파싱한다', () => {
    const prompt = buildDualTalkPrompt('INTJ', 'ENFP')
    expect(prompt).toContain('이안')
    expect(prompt).toContain('유즈')

    const fenced = '```json\n' +
      JSON.stringify([
        { speaker: 'INTJ', text: '계획부터 세워볼까, 유즈?' },
        { speaker: 'ENFP', text: '일단 아이디어부터 10개 쏟아내고 고르자!' },
        { speaker: 'INTJ', text: '좋아, 그중 핵심 2개는 내가 구조화할게.' },
        { speaker: 'ENFP', text: '역시 이안이랑 하면 완벽한 콤비라니까!' },
      ]) +
      '\n```'

    const parsed = parseDualTalkResponse(fenced, 'INTJ', 'ENFP')
    expect(parsed).toHaveLength(4)
    expect(parsed[0]).toEqual({ speaker: 'INTJ', name: '이안', text: '계획부터 세워볼까, 유즈?' })
    expect(parsed[1].name).toBe('유즈')

    // 잘못된 형식은 null 반환
    expect(parseDualTalkResponse('not json', 'INTJ', 'ENFP')).toBeNull()
    expect(parseDualTalkResponse('[{"speaker":"INTJ","text":"짧"}]', 'INTJ', 'ENFP')).toBeNull()
  })

  it('/api/chat task="dualTalk"는 allowlist 검증, 로컬 폴백, Gemini 응답 파싱을 수행한다', async () => {
    // 1. 잘못된 유형 차단
    const badRes = createMockRes()
    await handler({ method: 'POST', headers: {}, body: { task: 'dualTalk', typeA: 'XXXX', typeB: 'ENFP' } }, badRes)
    expect(badRes.statusCode).toBe(400)

    // 2. API 키 없을 때 결정적 폴백 반환
    const fallbackRes = createMockRes()
    await handler(
      { method: 'POST', headers: {}, body: { task: 'dualTalk', typeA: 'INTJ', typeB: 'ENFP' } },
      fallbackRes
    )
    expect(fallbackRes.statusCode).toBe(200)
    expect(fallbackRes.jsonBody.turns).toHaveLength(4)
    expect(fallbackRes.jsonBody.meta.isMock).toBe(true)

    // 3. Gemini가 유효한 4턴 JSON 반환 시 live 결과 사용
    process.env.GEMINI_API_KEY = 'fake-test-key'
    const livePayload = JSON.stringify([
      { speaker: 'INTJ', text: '유즈, 이번 여행 일정표 엑셀로 다 정리했어.' },
      { speaker: 'ENFP', text: '우와 최고! 근데 중간에 즉흥 카페 탐방 2시간만 비워둬!' },
      { speaker: 'INTJ', text: '이미 20% 버퍼 시간 잡아뒀지. 네 스타일 아니까.' },
      { speaker: 'ENFP', text: '헐 감동이야, 역시 우리 궁합은 못 이겨!' },
    ])
    const fetchImpl = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ candidates: [{ content: { parts: [{ text: livePayload }] } }] }),
    }))
    const liveRes = createMockRes()
    await handler(
      { method: 'POST', headers: {}, body: { task: 'dualTalk', typeA: 'INTJ', typeB: 'ENFP' } },
      liveRes,
      { fetchImpl }
    )
    expect(liveRes.statusCode).toBe(200)
    expect(liveRes.jsonBody.meta.isMock).toBe(false)
    expect(liveRes.jsonBody.turns[0].text).toContain('여행 일정표')
  })
})
