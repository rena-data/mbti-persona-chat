import { useEffect, useState } from 'react'
import ChatWindow from './ChatWindow.jsx'
import ProgressBar from './ProgressBar.jsx'
import { questionById } from '../lib/questions.js'
import { CHOICE_CONFIDENCE, applyAnswer, nextQuestion, estimateTotal, deriveType } from '../lib/diagnosis.js'

const GREETING =
  '안녕! 나는 대화로 성격 유형을 알아봐주는 친구야 🙂 딱딱한 검사 대신, 내가 묻는 말에 더 가까운 쪽을 골라주면 돼!'

export default function DiagnosisScreen({ state, update, onExit }) {
  const [typing, setTyping] = useState(false)

  // 첫 진입: 인사 + 첫 질문
  useEffect(() => {
    if (state.askedIds.length === 0) {
      const q = nextQuestion([], state.scores)
      update({
        diagMessages: [
          { role: 'bot', text: GREETING },
          { role: 'bot', text: q.text },
        ],
        askedIds: [q.id],
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const pending =
    state.answers.length < state.askedIds.length
      ? questionById(state.askedIds[state.askedIds.length - 1])
      : null

  // 선택지 클릭 (opt === null 이면 '반반' → 점수 없이 그 축 여분 질문 유도)
  function choose(opt) {
    if (!pending || typing) return
    const q = pending
    const label = opt ? opt.label : '음… 반반인데? 🤔'
    const messages = [...state.diagMessages, { role: 'user', text: label }]
    const answers = [
      ...state.answers,
      {
        questionId: q.id,
        axis: q.axis,
        answer: label,
        pole: opt ? opt.pole : null,
        confidence: opt ? CHOICE_CONFIDENCE : 0,
        reason: opt ? `「${opt.label}」를 골라서 ${opt.pole} 쪽으로 봤어` : `「${q.text}」에는 반반이라고 답했어`,
      },
    ]
    const scores = opt ? applyAnswer(state.scores, q.axis, opt.pole, CHOICE_CONFIDENCE) : state.scores
    update({ diagMessages: messages, answers, scores })
    setTyping(true)

    const react = opt ? opt.react : '반반일 수도 있지! 그럼 이따 다른 각도로 한 번 더 물어볼게 😉'
    setTimeout(() => {
      const next = nextQuestion(state.askedIds, scores)
      if (next) {
        update({
          diagMessages: [...messages, { role: 'bot', text: react }, { role: 'bot', text: next.text }],
          askedIds: [...state.askedIds, next.id],
        })
      } else {
        update({
          diagMessages: [...messages, { role: 'bot', text: react }, { role: 'bot', text: '좋아, 이제 알 것 같아! 결과 보여줄게 ✨' }],
          mbti: deriveType(scores),
          phase: 'result',
        })
      }
      setTyping(false)
    }, 700)
  }

  return (
    <div className="screen">
      <header className="topbar">
        <button className="back" onClick={onExit} aria-label="처음으로">
          ‹
        </button>
        <span className="topbar-title">💬 대화로 진단 중</span>
        <ProgressBar done={state.answers.length} total={estimateTotal(state.askedIds, state.scores)} />
      </header>
      <ChatWindow
        messages={state.diagMessages}
        typing={typing}
        footer={
          <div className="choices">
            {(pending?.options || []).map((o) => (
              <button key={o.pole} className="choice" disabled={typing} onClick={() => choose(o)}>
                {o.label}
              </button>
            ))}
            {pending && (
              <button className="choice neutral" disabled={typing} onClick={() => choose(null)}>
                음… 반반인데? 🤔
              </button>
            )}
          </div>
        }
      />
    </div>
  )
}
