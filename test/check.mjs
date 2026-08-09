// ponytail: 프레임워크 없는 assert 셀프체크 — 진단 로직·질문 데이터·페르소나 데이터·mock 핸들러
import assert from 'node:assert'
import {
  CHOICE_CONFIDENCE,
  applyAnswer,
  nextQuestion,
  deriveType,
  emptyScores,
} from '../src/lib/diagnosis.js'
import { AXES, SKELETON, SPARE_POOL, MAX_QUESTIONS } from '../src/lib/questions.js'
import { PERSONAS, MATCH } from '../src/lib/personas.js'
import handler from '../api/chat.js'

// --- 1. 질문 데이터 무결성: 모든 질문은 해당 축의 두 극을 정확히 1개씩 가진 2지선다 ---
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

// 회귀 테스트: TF 매핑 — 해결책 = T, 공감 = F (유저 리포트 반영)
const tf0 = SKELETON.find((q) => q.id === 'TF-0')
assert.equal(tf0.options.find((o) => o.label.includes('해결책')).pole, 'T')
assert.equal(tf0.options.find((o) => o.label.includes('공감')).pole, 'F')

// --- 2. 골격 4개 순서 + 명확히 고르면 꼬리질문 없음 ---
let scores = emptyScores()
let asked = []
const picks = [
  ['EI', 'E'],
  ['SN', 'N'],
  ['TF', 'F'],
  ['JP', 'P'],
]
for (const [axis, pole] of picks) {
  const q = nextQuestion(asked, scores)
  assert.equal(q.axis, axis, '골격 질문은 축 순서 고정')
  asked.push(q.id)
  scores = applyAnswer(scores, axis, pole, CHOICE_CONFIDENCE)
}
assert.equal(nextQuestion(asked, scores), null, '전부 명확하면 4개로 종료')
assert.equal(deriveType(scores), 'ENFP')

// --- 3. '반반'(점수 0) 축만 꼬리질문 + 여분 답으로 확정 ---
scores = emptyScores()
asked = []
for (const [axis, pole] of picks) {
  const q = nextQuestion(asked, scores)
  asked.push(q.id)
  if (axis !== 'TF') scores = applyAnswer(scores, axis, pole, CHOICE_CONFIDENCE) // TF는 반반 → 가산 없음
}
const follow = nextQuestion(asked, scores)
assert.equal(follow.axis, 'TF', "'반반'이었던 축(TF)만 추가")
asked.push(follow.id)
scores = applyAnswer(scores, 'TF', 'T', CHOICE_CONFIDENCE)
assert.equal(nextQuestion(asked, scores), null, '축당 여분 1개까지만')
assert.equal(deriveType(scores), 'ENTP')
assert.ok(asked.length <= MAX_QUESTIONS)

// --- 4. 전부 '반반'이어도 총 상한 7개 ---
scores = emptyScores()
asked = []
let q
while ((q = nextQuestion(asked, scores))) asked.push(q.id) // 점수 가산 없이 계속
assert.equal(asked.length, MAX_QUESTIONS, `상한 ${MAX_QUESTIONS}개 준수`)

// --- 5. 페르소나 데이터 무결성 ---
assert.equal(Object.keys(PERSONAS).length, 16)
assert.equal(Object.keys(MATCH).length, 16)
for (const [t, m] of Object.entries(MATCH)) {
  assert.ok(PERSONAS[m], `${t}의 궁합 ${m}이 페르소나에 존재`)
  assert.equal(MATCH[m], t, `궁합 매핑 대칭: ${t}↔${m}`)
}

// --- 6. mock 핸들러 (키 없이) ---
delete process.env.GEMINI_API_KEY
function call(body) {
  return new Promise((resolve) => {
    const res = {
      statusCode: 200,
      status(c) {
        this.statusCode = c
        return this
      },
      json(obj) {
        resolve({ code: this.statusCode, body: obj })
      },
    }
    handler({ method: 'POST', body }, res)
  })
}

const ch = await call({
  task: 'chat',
  system: 'test',
  messages: [
    { role: 'model', text: '인사' },
    { role: 'user', text: '안녕' },
  ],
})
assert.equal(ch.code, 200, '선두 model 메시지 병합/제거 후에도 정상 응답')
assert.ok(ch.body.text)

const bad = await call({ task: 'classify' })
assert.equal(bad.code, 400, 'classify는 제거됨 (진단은 로컬 선택형)')

console.log('✅ check passed — 질문 데이터 · 진단 로직 · 페르소나 데이터 · mock 핸들러 모두 정상')
