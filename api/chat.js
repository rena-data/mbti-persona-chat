// LLM 프록시 (Vercel 서버리스 함수) — 보안 강화 + 3-tier Gemini 폴백 + SSE 스트리밍 + 구조화 로깅
// 클라이언트 전달 body.system 완전 제거 → 서버에서 allowlist 검증 후 src/lib/personas.js로 조립

import crypto from 'node:crypto'
import {
  ASPECTS,
  PERSONAS,
  buildPersonaSystem,
  buildLocalFallbackReply,
} from '../src/lib/personas.js'
import {
  buildDualTalkPrompt,
  buildDeterministicDualTalk,
  parseDualTalkResponse,
} from '../src/lib/compatibility.js'

export const GEMINI_MODELS = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash']

const MAX_MESSAGES = 30
const MAX_MESSAGE_CHARS = 1000
const MAX_TOTAL_CHARS = 12000
const MAX_SUMMARY_CHARS = 480
const MAX_RATE_BUCKETS = 5000

// 인메모리 슬라이딩 윈도우 IP Rate Limiter (기본 20 req / 60s)
const rateBuckets = new Map()

export function resetRateLimit() {
  rateBuckets.clear()
}

function getRateConfig() {
  const max = Math.max(1, Number(process.env.RATE_LIMIT_MAX) || 20)
  const windowMs = Math.max(1000, Number(process.env.RATE_LIMIT_WINDOW_MS) || 60_000)
  return { max, windowMs }
}

function getClientIp(req) {
  const xff = req.headers?.['x-forwarded-for']
  if (typeof xff === 'string' && xff.trim()) {
    return xff.split(',')[0].trim()
  }
  return req.socket?.remoteAddress || 'unknown'
}

export function checkRateLimit(ip, now = Date.now()) {
  const { max, windowMs } = getRateConfig()
  const cutoff = now - windowMs
  const existing = rateBuckets.get(ip) || []
  const recent = existing.filter((ts) => ts > cutoff)

  if (recent.length >= max) {
    const oldest = recent[0]
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000))
    rateBuckets.set(ip, recent)
    return { allowed: false, retryAfterSec, remaining: 0 }
  }

  recent.push(now)
  if (rateBuckets.size >= MAX_RATE_BUCKETS && !rateBuckets.has(ip)) {
    const firstKey = rateBuckets.keys().next().value
    if (firstKey !== undefined) rateBuckets.delete(firstKey)
  }
  rateBuckets.set(ip, recent)
  return { allowed: true, retryAfterSec: 0, remaining: max - recent.length }
}

export function isOriginAllowed(originHeader, allowedEnv = process.env.ALLOWED_ORIGIN) {
  if (!allowedEnv || !allowedEnv.trim()) return true
  if (!originHeader || typeof originHeader !== 'string') return false
  let incomingOrigin
  try {
    incomingOrigin = new URL(originHeader).origin
  } catch {
    return false
  }
  const allowedList = allowedEnv
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      try {
        return new URL(s).origin
      } catch {
        return null
      }
    })
    .filter(Boolean)
  return allowedList.some((allowed) => incomingOrigin === allowed)
}

const str = (v, max) => (typeof v === 'string' ? v.slice(0, max).trim() : '')

export function validateDualTalkInput(body) {
  if (!body || typeof body !== 'object') {
    return { error: 'invalid request body' }
  }
  const { task, typeA, typeB } = body
  if (task !== 'dualTalk') {
    return { error: 'unknown task' }
  }
  if (typeof typeA !== 'string' || !PERSONAS[typeA]) {
    return { error: 'invalid typeA' }
  }
  if (typeof typeB !== 'string' || !PERSONAS[typeB]) {
    return { error: 'invalid typeB' }
  }
  return {
    data: {
      task: 'dualTalk',
      typeA,
      typeB,
      system: buildDualTalkPrompt(typeA, typeB),
    },
  }
}

export function validateChatInput(body) {
  if (!body || typeof body !== 'object') {
    return { error: 'invalid request body' }
  }
  const { task, personaType, userType, intimacyLevel = 1, diagnosisSummary = '', aspect = null, messages, stream = false } = body

  if (task !== 'chat') {
    return { error: 'unknown task' }
  }
  if (typeof personaType !== 'string' || !PERSONAS[personaType]) {
    return { error: 'invalid personaType' }
  }
  if (typeof userType !== 'string' || !PERSONAS[userType]) {
    return { error: 'invalid userType' }
  }
  const parsedLv = Number(intimacyLevel)
  if (!Number.isFinite(parsedLv) || parsedLv < 1 || parsedLv > 10) {
    return { error: 'invalid intimacyLevel' }
  }
  const clampedLv = Math.max(1, Math.min(5, Math.floor(parsedLv)))

  if (aspect !== null && aspect !== undefined && aspect !== '') {
    if (typeof aspect !== 'string' || !ASPECTS.includes(aspect)) {
      return { error: 'invalid aspect' }
    }
  }
  const safeAspect = aspect && ASPECTS.includes(aspect) ? aspect : null
  const safeSummary = str(diagnosisSummary, MAX_SUMMARY_CHARS)

  if (!Array.isArray(messages) || messages.length === 0) {
    return { error: 'messages must be a non-empty array' }
  }

  let totalChars = 0
  const raw = []
  for (const m of messages.slice(-MAX_MESSAGES)) {
    if (!m || typeof m !== 'object') continue
    const text = str(m.text, MAX_MESSAGE_CHARS)
    if (!text) continue
    totalChars += text.length
    if (totalChars > MAX_TOTAL_CHARS) {
      return { error: 'messages exceed total length limit' }
    }
    raw.push({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text }],
    })
  }

  // Gemini는 user/model 교대 + user 시작을 기대 → 연속 같은 role 병합, 선두 model 제거
  const normalized = []
  for (const m of raw) {
    const last = normalized[normalized.length - 1]
    if (last && last.role === m.role) last.parts[0].text += '\n' + m.parts[0].text
    else normalized.push(m)
  }
  while (normalized.length && normalized[0].role !== 'user') normalized.shift()
  if (!normalized.length) {
    return { error: 'at least one user message is required' }
  }

  const lastUserMsg =
    [...normalized].reverse().find((m) => m.role === 'user')?.parts?.[0]?.text || ''
  const turnIndex = Math.max(0, normalized.filter((m) => m.role === 'user').length - 1)

  // 서버 측에서만 시스템 프롬프트 조립 (body.system은 절대 사용하지 않음)
  const system = buildPersonaSystem(personaType, userType, clampedLv, {
    diagnosisSummary: safeSummary,
    aspect: safeAspect,
  })

  return {
    data: {
      personaType,
      userType,
      intimacyLevel: clampedLv,
      diagnosisSummary: safeSummary,
      aspect: safeAspect,
      messages: normalized,
      lastUserMessage: lastUserMsg,
      turnIndex,
      system,
      stream: Boolean(stream),
    },
  }
}

function logRequest(entry) {
  console.log(JSON.stringify(entry))
}

function textOf(data) {
  const t = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || ''
  if (!t) throw new Error('empty LLM response')
  return t
}

async function callGeminiModel(model, payload, apiKey, fetchImpl = fetch) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`
  const r = await fetchImpl(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify(payload),
  })
  if (!r.ok) {
    const errText = (await r.text().catch(() => '')).slice(0, 240)
    throw new Error(`Gemini(${model}) ${r.status}: ${errText}`)
  }
  return r.json()
}

async function callGeminiWithFallback(payload, apiKey, fetchImpl = fetch) {
  let fallbackCount = 0
  let lastErr = null
  for (let i = 0; i < GEMINI_MODELS.length; i++) {
    const model = GEMINI_MODELS[i]
    try {
      const data = await callGeminiModel(model, payload, apiKey, fetchImpl)
      return { text: textOf(data), modelUsed: model, fallbackCount, isMock: false }
    } catch (e) {
      lastErr = e
      fallbackCount += 1
    }
  }
  return { error: lastErr, fallbackCount }
}

function splitIntoChunks(text, size = 14) {
  const chunks = []
  for (let i = 0; i < text.length; i += size) {
    chunks.push(text.slice(i, i + size))
  }
  return chunks.length ? chunks : [text]
}

function writeSse(res, payload) {
  res.write(`data: ${JSON.stringify(payload)}\n\n`)
}

async function streamGeminiModel(model, payload, apiKey, res, fetchImpl = fetch) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse`
  const r = await fetchImpl(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify(payload),
  })
  if (!r.ok || !r.body) {
    const errText = (await r.text().catch(() => '')).slice(0, 240)
    throw new Error(`GeminiStream(${model}) ${r.status}: ${errText}`)
  }

  const reader = r.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let fullText = ''
  let emitted = false

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const parts = buffer.split(/\r?\n\r?\n/)
    buffer = parts.pop() || ''

    for (const part of parts) {
      const lines = part.split(/\r?\n/).filter((l) => l.startsWith('data:'))
      for (const line of lines) {
        const rawJson = line.slice(5).trim()
        if (!rawJson || rawJson === '[DONE]') continue
        try {
          const parsed = JSON.parse(rawJson)
          const delta = parsed?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || ''
          if (delta) {
            if (!emitted && !res.headersSent) {
              res.setHeader('Content-Type', 'text/event-stream; charset=utf-8')
              res.setHeader('Cache-Control', 'no-cache, no-transform')
              res.setHeader('Connection', 'keep-alive')
              res.flushHeaders?.()
            }
            emitted = true
            fullText += delta
            writeSse(res, { delta })
          }
        } catch {
          /* ignore malformed SSE chunk */
        }
      }
    }
  }

  if (!fullText) throw new Error(`empty stream from ${model}`)
  return fullText
}

export default async function handler(req, res, deps = {}) {
  const startMs = Date.now()
  const requestId = crypto.randomUUID ? crypto.randomUUID() : `req-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  const fetchImpl = deps.fetchImpl || globalThis.fetch

  if (req.method !== 'POST') {
    logRequest({ requestId, status: 405, latencyMs: Date.now() - startMs, isMock: false, modelUsed: null, fallbackCount: 0 })
    return res.status(405).json({ error: 'POST only' })
  }

  if (!isOriginAllowed(req.headers?.origin)) {
    logRequest({ requestId, status: 403, latencyMs: Date.now() - startMs, isMock: false, modelUsed: null, fallbackCount: 0 })
    return res.status(403).json({ error: 'forbidden origin' })
  }

  const ip = getClientIp(req)
  const rl = checkRateLimit(ip)
  if (!rl.allowed) {
    res.setHeader?.('Retry-After', String(rl.retryAfterSec))
    logRequest({ requestId, status: 429, latencyMs: Date.now() - startMs, isMock: false, modelUsed: null, fallbackCount: 0 })
    return res.status(429).json({ error: '요청이 너무 많아요. 잠시 후 다시 시도해 주세요.' })
  }

  if (req.body?.task === 'dualTalk') {
    const validatedTalk = validateDualTalkInput(req.body)
    if (validatedTalk.error) {
      logRequest({ requestId, status: 400, latencyMs: Date.now() - startMs, isMock: false, modelUsed: null, fallbackCount: 0 })
      return res.status(400).json({ error: validatedTalk.error })
    }
    const { typeA, typeB, system } = validatedTalk.data
    const apiKey = process.env.GEMINI_API_KEY
    let turns = null
    let modelUsed = 'local-fallback'
    let fallbackCount = 0
    let isMock = true

    if (apiKey) {
      const payload = {
        systemInstruction: { parts: [{ text: system }] },
        contents: [
          {
            role: 'user',
            parts: [{ text: `${typeA}와 ${typeB} 두 AI 페르소나의 4턴 궁합 티키타카 대화를 JSON 배열로 만들어줘.` }],
          },
        ],
        generationConfig: { temperature: 0.9, maxOutputTokens: 700 },
      }
      const result = await callGeminiWithFallback(payload, apiKey, fetchImpl)
      fallbackCount = result.fallbackCount
      if (!result.error && result.text) {
        const parsed = parseDualTalkResponse(result.text, typeA, typeB)
        if (parsed) {
          turns = parsed
          modelUsed = result.modelUsed
          isMock = false
        }
      }
    }

    if (!turns) {
      turns = buildDeterministicDualTalk(typeA, typeB)
    }

    const latencyMs = Date.now() - startMs
    const meta = { requestId, modelUsed, fallbackCount, latencyMs, isMock }
    logRequest({
      requestId,
      task: 'dualTalk',
      pair: `${typeA}-${typeB}`,
      modelUsed,
      fallbackCount,
      latencyMs,
      status: 200,
      isMock,
    })
    return res.status(200).json({ turns, meta })
  }

  const validated = validateChatInput(req.body)
  if (validated.error) {
    logRequest({ requestId, status: 400, latencyMs: Date.now() - startMs, isMock: false, modelUsed: null, fallbackCount: 0 })
    return res.status(400).json({ error: validated.error })
  }

  const input = validated.data
  const apiKey = process.env.GEMINI_API_KEY
  const payload = {
    systemInstruction: { parts: [{ text: input.system }] },
    contents: input.messages,
    generationConfig: { temperature: 0.85, maxOutputTokens: 1024 },
  }

  // --- SSE 스트리밍 모드 ---
  if (input.stream) {
    let modelUsed = 'local-fallback'
    let fallbackCount = 0
    let isMock = true

    if (apiKey) {
      let streamed = false
      for (let i = 0; i < GEMINI_MODELS.length; i++) {
        const model = GEMINI_MODELS[i]
        try {
          await streamGeminiModel(model, payload, apiKey, res, fetchImpl)
          modelUsed = model
          isMock = false
          streamed = true
          break
        } catch {
          fallbackCount += 1
        }
      }
      if (!streamed) {
        isMock = true
        modelUsed = 'local-fallback'
      }
    }

    if (isMock) {
      if (!res.headersSent) {
        res.setHeader('Content-Type', 'text/event-stream; charset=utf-8')
        res.setHeader('Cache-Control', 'no-cache, no-transform')
        res.setHeader('Connection', 'keep-alive')
        res.flushHeaders?.()
      }
      const fallbackText = buildLocalFallbackReply({
        personaType: input.personaType,
        userType: input.userType,
        intimacyLevel: input.intimacyLevel,
        aspect: input.aspect,
        lastUserMessage: input.lastUserMessage,
        turnIndex: input.turnIndex,
      })
      const chunks = splitIntoChunks(fallbackText, 16)
      const delayMs = process.env.NODE_ENV === 'test' || process.env.VITEST ? 0 : 18
      for (const delta of chunks) {
        writeSse(res, { delta })
        if (delayMs > 0) await new Promise((r) => setTimeout(r, delayMs))
      }
    }

    const latencyMs = Date.now() - startMs
    const meta = { requestId, modelUsed, fallbackCount, latencyMs, isMock }
    writeSse(res, { done: true, meta })
    res.end()

    logRequest({
      requestId,
      personaType: input.personaType,
      modelUsed,
      fallbackCount,
      latencyMs,
      status: 200,
      isMock,
    })
    return
  }

  // --- 일반 JSON 응답 모드 (하위 호환) ---
  let text = ''
  let modelUsed = 'local-fallback'
  let fallbackCount = 0
  let isMock = true

  if (apiKey) {
    const result = await callGeminiWithFallback(payload, apiKey, fetchImpl)
    fallbackCount = result.fallbackCount
    if (!result.error && result.text) {
      text = result.text
      modelUsed = result.modelUsed
      isMock = false
    }
  }

  if (isMock) {
    text = buildLocalFallbackReply({
      personaType: input.personaType,
      userType: input.userType,
      intimacyLevel: input.intimacyLevel,
      aspect: input.aspect,
      lastUserMessage: input.lastUserMessage,
      turnIndex: input.turnIndex,
    })
  }

  const latencyMs = Date.now() - startMs
  const meta = { requestId, modelUsed, fallbackCount, latencyMs, isMock }
  logRequest({
    requestId,
    personaType: input.personaType,
    modelUsed,
    fallbackCount,
    latencyMs,
    status: 200,
    isMock,
  })
  return res.status(200).json({ text, meta })
}
