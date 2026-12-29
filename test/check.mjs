// 빠른 셀프체크 (npm run check) — 12문항 4지선다 진단 로직·질문 데이터·페르소나 데이터·보안 핸들러
import assert from 'node:assert'
import {
  CHOICE_CONFIDENCE,
  STRONG_INTENSITY,
  applyAnswer,
  nextQuestion,
  deriveType,
  emptyScores,
  axisConfidence,
} from '../src/lib/diagnosis.js'
import { AXES, SKELETON, SPARE_POOL, MAX_QUESTIONS } from '../src/lib/questions.js'
import { PERSONAS, MATCH } from '../src/lib/personas.js'
import handler, { resetRateLimit } from '../api/chat.js'

const allQuestions = [...SKELETON, ...Object.values(SPARE_POOL).flat()]
assert.equal(allQuestions.length, MAX_QUESTIONS, '총 12문항 유지')
for (const q of allQuestions) {
  const { poles } = AXES.find((a) => a.key === q.axis)
  assert.equal(q.options.length, 4, `${q.id}: 4단계 뉘앙스 선택지`)
  assert.deepEqual(
    [...new Set(q.options.map((o) => o.pole))].sort(),
    [...poles].sort(),
    `${q.id}: 선택지 극이 축(${q.axis})의 두 극과 일치`
  )
  for (const o of q.options) assert.ok(o.label && o.react && o.intensity > 0, `${q.id}: label/react/intensity 존재`)
}

let scores = emptyScores()
const asked = []
const answers = []
const target = { EI: 'E', SN: 'N', TF: 'F', JP: 'P' }
let q
while ((q = nextQuestion(asked, scores))) {
  asked.push(q.id)
  const pole = target[q.axis]
  const conf = Number((CHOICE_CONFIDENCE * (q.weight || 1) * STRONG_INTENSITY).toFixed(4))
  scores = applyAnswer(scores, q.axis, pole, conf)
  answers.push({ questionId: q.id, axis: q.axis, pole })
}
assert.equal(asked.length, 12)
assert.equal(nextQuestion(asked, scores), null)
assert.equal(deriveType(scores), 'ENFP')
const conf = axisConfidence(scores, answers)
assert.ok(conf.EI >= 0.9 && conf.EI <= 0.96, '전 문항 강한 선택 확신도 90~96%')

assert.equal(Object.keys(PERSONAS).length, 16)
assert.equal(Object.keys(MATCH).length, 16)

delete process.env.GEMINI_API_KEY
resetRateLimit()
function call(body) {
  return new Promise((resolve) => {
    const res = {
      statusCode: 200,
      setHeader() {},
      status(c) {
        this.statusCode = c
        return this
      },
      json(obj) {
        resolve({ code: this.statusCode, body: obj })
      },
    }
    handler({ method: 'POST', headers: {}, body }, res)
  })
}

const ch = await call({
  task: 'chat',
  personaType: 'ENFP',
  userType: 'ENFP',
  intimacyLevel: 1,
  messages: [
    { role: 'model', text: '인사' },
    { role: 'user', text: '안녕' },
  ],
})
assert.equal(ch.code, 200)
assert.ok(ch.body.text)

const bad = await call({ task: 'classify' })
assert.equal(bad.code, 400)

console.log('✅ check passed — 12문항 질문 데이터 · 진단 로직 · 페르소나 데이터 · 보안 핸들러 모두 정상')
