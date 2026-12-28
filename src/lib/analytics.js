// 경량 퍼널 이벤트 트래커 (localStorage 저장 + ?debug=1 인스펙터 조회용)

const ANALYTICS_KEY = 'mbti-persona-chat/analytics-v1'
const MAX_EVENTS = 100

export const FUNNEL_STEPS = ['intro', 'diagnosis_start', 'result', 'persona_pick', 'first_turn', 'lv2']

function readStore() {
  try {
    if (typeof localStorage === 'undefined') return []
    const raw = localStorage.getItem(ANALYTICS_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeStore(events) {
  try {
    if (typeof localStorage === 'undefined') return
    localStorage.setItem(ANALYTICS_KEY, JSON.stringify(events.slice(-MAX_EVENTS)))
  } catch {
    /* ignore */
  }
}

export function trackEvent(name, props = {}) {
  if (!name || typeof name !== 'string') return null
  const entry = {
    name,
    props,
    ts: new Date().toISOString(),
  }
  const events = readStore()
  events.push(entry)
  writeStore(events)
  return entry
}

export function getEvents() {
  return readStore()
}

export function clearEvents() {
  try {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(ANALYTICS_KEY)
  } catch {
    /* ignore */
  }
}

export function getFunnelSummary(events = readStore()) {
  const counts = {}
  for (const step of FUNNEL_STEPS) counts[step] = 0
  for (const ev of events) {
    if (ev.name in counts) counts[ev.name] += 1
  }
  return FUNNEL_STEPS.map((step) => ({
    step,
    count: counts[step],
    reached: counts[step] > 0,
  }))
}
