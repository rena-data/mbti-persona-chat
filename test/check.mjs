// 빠른 셀프체크 (npm run check) — 진단 로직·질문 데이터·페르소나 데이터·보안 핸들러
import assert from 'node:assert'
import {
  CHOICE_CONFIDENCE,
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
for (const q of allQuestions) {
  const { poles } = AXES.find((a) => a.key === q.axis)
  assert.equal(q.options.length, 2, `${q.id}: 선택지는 2개`)
  assert.deepEqual(
    q.options.map((o) => o.pole).sort(),
    [...poles].sort(),
    `${q.id}: 선택지 극이 축(${q.axis})의 두 극과 일치`
  )
  for (const o of q.options) assert.ok(o.label && o.react, `${q.id}: label/react 존재`)
}

let scores = emptyScores()
let asked = []
const answers = []
const picks = [
  ['EI', 'E'],
  ['SN', 'N'],
  ['TF', 'F'],
  ['JP', 'P'],
]
for (const [axis, pole] of picks) {
  const q = nextQuestion(asked, scores)
  assert.equal(q.axis, axis)
  asked.push(q.id)
  scores = applyAnswer(scores, axis, pole, CHOICE_CONFIDENCE)
  answers.push({ axis, pole })
}
assert.equal(nextQuestion(asked, scores), null)
assert.equal(deriveType(scores), 'ENFP')
const conf = axisConfidence(scores, answers)
assert.ok(conf.EI >= 0.85 && conf.EI <= 1, '명확한 답변 확신도 85~100%')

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

console.log('✅ check passed — 질문 데이터 · 진단 로직 · 페르소나 데이터 · 보안 핸들러 모두 정상')
