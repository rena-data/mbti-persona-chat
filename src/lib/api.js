// 서버리스 프록시 호출 (브라우저 → /api/chat → LLM)
// 진단은 선택형이라 LLM 불필요 — 페르소나 대화만 호출

export async function personaChat(system, messages) {
  const r = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ task: 'chat', system, messages }),
  })
  const data = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(data.error || `요청 실패 (${r.status})`)
  return data
}
