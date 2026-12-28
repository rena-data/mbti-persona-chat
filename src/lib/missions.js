// 관점 칩 코칭 응답에서 실천 팁을 파싱해 "내 강점 미션 트래커" 항목으로 저장

export function extractMissionTips(text, aspect, personaType) {
  if (typeof text !== 'string' || !text.trim()) return []
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)

  const tips = []
  for (const line of lines) {
    const m = line.match(/^(?:[•\-*]|(?:\d+)[.)]|💡|✅|👉)\s*(.+)$/)
    if (!m) continue
    const cleaned = m[1]
      .replace(/^(?:실천\s*팁|팁|추천|미션)\s*[:：]\s*/i, '')
      .replace(/\*\*/g, '')
      .trim()
    if (cleaned.length >= 6 && cleaned.length <= 140) {
      tips.push(cleaned)
    }
  }

  return tips.slice(0, 3).map((tipText, idx) => ({
    id: `m-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    aspect: aspect || '코칭',
    personaType: personaType || null,
    text: tipText,
    done: false,
    createdAt: Date.now(),
  }))
}

export function mergeMissions(existing = [], incoming = [], maxCount = 24) {
  const seen = new Set(existing.map((m) => m.text.trim()))
  const added = []
  for (const item of incoming) {
    const key = item.text.trim()
    if (!key || seen.has(key)) continue
    seen.add(key)
    added.push(item)
  }
  return {
    missions: [...added, ...existing].slice(0, maxCount),
    addedCount: added.length,
  }
}
