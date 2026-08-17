// LLM 프록시 (Vercel 서버리스 함수) — 브라우저에 API 키 노출 금지
// 진단은 선택형(로컬 계산)이라 LLM 불필요 → 페르소나 대화(chat)만 처리
// GEMINI_API_KEY 없으면 mock 모드: 가짜 응답으로 전체 UI 흐름 테스트 가능
// ponytail: Claude로 바꾸려면 이 파일의 callGemini만 교체하면 됨

const GEMINI_URL =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent'

const str = (v, max) => (typeof v === 'string' ? v.slice(0, max).trim() : '')

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' })
  // 남용 방어: ALLOWED_ORIGIN 설정 시 같은 사이트 요청만 허용 (미설정이면 통과 — 로컬 무마찰)
  // ponytail: 진짜 rate limit은 인프라 필요 — 배포 후 비용 이슈 생기면 Vercel WAF/Upstash 고려
  const allowed = process.env.ALLOWED_ORIGIN
  if (allowed && !(req.headers.origin || '').startsWith(allowed))
    return res.status(403).json({ error: 'forbidden origin' })
  const { task } = req.body || {}
  try {
    if (task === 'chat') return res.status(200).json(await chat(req.body))
    return res.status(400).json({ error: 'unknown task' })
  } catch (e) {
    return res.status(502).json({ error: String((e && e.message) || e) })
  }
}

// --- chat: 페르소나 대화 (system + 히스토리) → {text} ---
async function chat(body) {
  const system = str(body.system, 8000)
  const raw = (Array.isArray(body.messages) ? body.messages : [])
    .slice(-40)
    .map((m) => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: str(m.text, 4000) }],
    }))
    .filter((m) => m.parts[0].text)

  // Gemini는 user/model 교대 + user 시작을 기대 → 연속 같은 role 병합, 선두 model 제거
  const messages = []
  for (const m of raw) {
    const last = messages[messages.length - 1]
    if (last && last.role === m.role) last.parts[0].text += '\n' + m.parts[0].text
    else messages.push(m)
  }
  while (messages.length && messages[0].role !== 'user') messages.shift()
  if (!system || !messages.length) throw new Error('bad chat input')

  if (!process.env.GEMINI_API_KEY)
    return {
      text: '(모의 응답) 지금은 mock 모드야! .env에 GEMINI_API_KEY를 넣으면 진짜 대화가 돼. 그래도 화면 흐름은 다 볼 수 있어 🙂',
    }

  const data = await callGemini({
    systemInstruction: { parts: [{ text: system }] },
    contents: messages,
    generationConfig: { temperature: 0.9, maxOutputTokens: 1024 },
  })
  return { text: textOf(data) }
}

async function callGemini(payload) {
  // 키는 쿼리스트링 대신 헤더로 — URL 로깅 경로에 키가 남지 않게
  const r = await fetch(GEMINI_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
    body: JSON.stringify(payload),
  })
  if (!r.ok) throw new Error(`Gemini ${r.status}: ${(await r.text()).slice(0, 300)}`)
  return r.json()
}

function textOf(data) {
  const t = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') || ''
  if (!t) throw new Error('empty LLM response')
  return t
}
