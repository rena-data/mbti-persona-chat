import { describe, it, expect, vi, afterEach } from 'vitest'
import { personaChat } from '../src/lib/api.js'

describe('src/lib/api.js 클라이언트 SSE 스트리밍 & JSON 폴백 & 보안 페이로드', () => {
  const origFetch = globalThis.fetch

  afterEach(() => {
    globalThis.fetch = origFetch
  })

  it('요청 본문에 system 필드를 절대 포함하지 않고 구조화 필드만 전송한다', async () => {
    let capturedBody = null
    globalThis.fetch = vi.fn(async (_url, init) => {
      capturedBody = JSON.parse(init.body)
      return {
        ok: true,
        status: 200,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: async () => ({ text: '안녕!', meta: { isMock: true } }),
      }
    })

    const res = await personaChat({
      personaType: 'INTJ',
      userType: 'ENFP',
      intimacyLevel: 2,
      diagnosisSummary: 'EI(E 경향)',
      aspect: '일·공부',
      messages: [{ role: 'user', text: '하이' }],
      stream: false,
    })

    expect(capturedBody).not.toHaveProperty('system')
    expect(capturedBody.personaType).toBe('INTJ')
    expect(capturedBody.userType).toBe('ENFP')
    expect(capturedBody.aspect).toBe('일·공부')
    expect(res.text).toBe('안녕!')
  })

  it('SSE 응답(text/event-stream)을 ReadableStream으로 읽어 onChunk를 점진 호출한다', async () => {
    const encoder = new TextEncoder()
    const body = new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode('data: {"delta":"반가워 "}\n\n'))
        controller.enqueue(encoder.encode('data: {"delta":"친구야!"}\n\n'))
        controller.enqueue(encoder.encode('data: {"done":true,"meta":{"modelUsed":"gemini-2.5-flash","isMock":false}}\n\n'))
        controller.close()
      },
    })

    globalThis.fetch = vi.fn(async () => ({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'text/event-stream; charset=utf-8' }),
      body,
    }))

    const chunks = []
    const res = await personaChat({
      personaType: 'ENFP',
      userType: 'ENFP',
      intimacyLevel: 1,
      messages: [{ role: 'user', text: '안녕' }],
      stream: true,
      onChunk: (acc) => chunks.push(acc),
    })

    expect(chunks).toEqual(['반가워 ', '반가워 친구야!'])
    expect(res.text).toBe('반가워 친구야!')
    expect(res.meta.modelUsed).toBe('gemini-2.5-flash')
  })

  it('HTTP 429 또는 500 오류 시 서버 에러 메시지로 예외를 던진다', async () => {
    globalThis.fetch = vi.fn(async () => ({
      ok: false,
      status: 429,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({ error: '요청이 너무 많아요.' }),
    }))

    await expect(
      personaChat({
        personaType: 'ENFP',
        userType: 'ENFP',
        messages: [{ role: 'user', text: '테스트' }],
      })
    ).rejects.toThrow('요청이 너무 많아요.')
  })

  it('빈 SSE 스트림이면 예외를 던진다', async () => {
    const encoder = new TextEncoder()
    const body = new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode('data: {"done":true}\n\n'))
        controller.close()
      },
    })
    globalThis.fetch = vi.fn(async () => ({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'text/event-stream' }),
      body,
    }))

    await expect(
      personaChat({
        personaType: 'ENFP',
        userType: 'ENFP',
        messages: [{ role: 'user', text: '테스트' }],
      })
    ).rejects.toThrow('빈 스트리밍 응답')
  })

  it('JSON 응답에 text가 없으면 예외를 던진다', async () => {
    globalThis.fetch = vi.fn(async () => ({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({}),
    }))

    await expect(
      personaChat({
        personaType: 'ENFP',
        userType: 'ENFP',
        messages: [{ role: 'user', text: '테스트' }],
        stream: false,
      })
    ).rejects.toThrow('응답 형식이 올바르지 않아요')
  })
})
