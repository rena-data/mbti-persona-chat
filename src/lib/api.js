// 서버리스 프록시 호출 (브라우저 → /api/chat → Gemini SSE 스트리밍 / JSON 폴백)
// 보안: 클라이언트는 system 프롬프트를 보내지 않고 검증된 구조화 필드만 전달

export async function personaChat({
  personaType,
  userType,
  intimacyLevel = 1,
  diagnosisSummary = '',
  aspect = null,
  messages,
  stream = true,
  onChunk,
  signal,
}) {
  const r = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      task: 'chat',
      personaType,
      userType,
      intimacyLevel,
      diagnosisSummary,
      aspect,
      messages,
      stream,
    }),
  })

  if (!r.ok) {
    const data = await r.json().catch(() => ({}))
    throw new Error(data.error || `요청 실패 (${r.status})`)
  }

  const contentType = r.headers.get('content-type') || ''
  if (contentType.includes('text/event-stream') && r.body) {
    const reader = r.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    let fullText = ''
    let meta = null

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const blocks = buffer.split(/\r?\n\r?\n/)
      buffer = blocks.pop() || ''

      for (const block of blocks) {
        const lines = block.split(/\r?\n/).filter((l) => l.startsWith('data:'))
        for (const line of lines) {
          const payload = line.slice(5).trim()
          if (!payload) continue
          try {
            const parsed = JSON.parse(payload)
            if (typeof parsed.delta === 'string') {
              fullText += parsed.delta
              onChunk?.(fullText, parsed.delta)
            }
            if (parsed.done && parsed.meta) {
              meta = parsed.meta
            }
          } catch {
            /* ignore malformed chunk */
          }
        }
      }
    }

    if (!fullText) throw new Error('빈 스트리밍 응답을 받았어요')
    return { text: fullText, meta }
  }

  const data = await r.json().catch(() => ({}))
  if (!data.text) throw new Error(data.error || '응답 형식이 올바르지 않아요')
  onChunk?.(data.text, data.text)
  return data
}

export async function fetchDualPersonaTalk({ typeA, typeB, signal } = {}) {
  const r = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      task: 'dualTalk',
      typeA,
      typeB,
    }),
  })

  if (!r.ok) {
    const data = await r.json().catch(() => ({}))
    throw new Error(data.error || `요청 실패 (${r.status})`)
  }

  const data = await r.json().catch(() => ({}))
  if (!Array.isArray(data.turns) || data.turns.length !== 4) {
    throw new Error(data.error || '듀얼 토크 응답 형식이 올바르지 않아요')
  }
  return data
}
