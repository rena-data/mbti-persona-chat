import { useEffect, useRef, useState } from 'react'
import ChatWindow from './ChatWindow.jsx'
import ProgressBar from './ProgressBar.jsx'
import { questionById } from '../lib/questions.js'
import {
  CHOICE_CONFIDENCE,
  applyAnswer,
  emptyScores,
  nextQuestion,
  estimateTotal,
  deriveType,
  getUncertainAxes,
} from '../lib/diagnosis.js'
import { trackEvent } from '../lib/analytics.js'

const GREETING =
  '안녕! 나는 대화로 성격 유형을 알아봐주는 친구야. 딱딱한 60문항 검사 대신, 내가 묻는 말에 더 가까운 쪽을 골라주면 돼!'

function recomputeScores(answers) {
  return answers.reduce(
    (acc, a) => (a.pole && a.confidence ? applyAnswer(acc, a.axis, a.pole, a.confidence) : acc),
    emptyScores()
  )
}

export default function DiagnosisScreen({ state, update, onExit }) {
  const [typing, setTyping] = useState(false)
  const timerRef = useRef(null)

  // 언마운트 시 대기 중인 setTimeout 정리
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
    }
  }, [])

  // 첫 진입: 인사 + 첫 질문
  useEffect(() => {
    if (state.askedIds.length === 0) {
      const q = nextQuestion([], state.scores)
      trackEvent('diagnosis_start')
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
    const askedIdsSnapshot = [...state.askedIds]
    update({ diagMessages: messages, answers, scores })
    setTyping(true)

    const react = opt ? opt.react : '반반일 수도 있지! 그럼 이따 다른 각도로 한 번 더 물어볼게 😉'
    timerRef.current = setTimeout(() => {
      timerRef.current = null
      const next = nextQuestion(askedIdsSnapshot, scores)
      if (next) {
        update({
          diagMessages: [...messages, { role: 'bot', text: react }, { role: 'bot', text: next.text }],
          askedIds: [...askedIdsSnapshot, next.id],
        })
      } else {
        const mbti = deriveType(scores, { seed: state.sessionSeed })
        const uncertainAxes = getUncertainAxes(scores)
        trackEvent('result', { mbti, uncertainCount: uncertainAxes.length })
        update({
          diagMessages: [
            ...messages,
            { role: 'bot', text: react },
            { role: 'bot', text: '좋아, 이제 알 것 같아! 결과 보여줄게 ✨' },
          ],
          mbti,
          uncertainAxes,
          phase: 'result',
        })
      }
      setTyping(false)
    }, 520)
  }

  // 이전 질문으로 되돌리기 (Undo)
  function undoLastAnswer() {
    if (typing || state.answers.length === 0) return
    const nextAnswers = state.answers.slice(0, -1)
    const nextAskedIds = state.askedIds.slice(0, nextAnswers.length + 1)
    const nextScores = recomputeScores(nextAnswers)

    // diagMessages 재구성: 인사 + (질문, 답변, 리액션)... + 현재 질문
    const rebuilt = [{ role: 'bot', text: GREETING }]
    for (let i = 0; i < nextAskedIds.length; i++) {
      const q = questionById(nextAskedIds[i])
      if (q) rebuilt.push({ role: 'bot', text: q.text })
      const ans = nextAnswers[i]
      if (ans) {
        rebuilt.push({ role: 'user', text: ans.answer })
        const matchedOpt = q?.options?.find((o) => o.pole === ans.pole)
        const react = matchedOpt
          ? matchedOpt.react
          : '반반일 수도 있지! 그럼 이따 다른 각도로 한 번 더 물어볼게 😉'
        rebuilt.push({ role: 'bot', text: react })
      }
    }

    trackEvent('diagnosis_undo', { remaining: nextAnswers.length })
    update({
      answers: nextAnswers,
      askedIds: nextAskedIds,
      scores: nextScores,
      diagMessages: rebuilt,
    })
  }

  return (
    <div className="screen">
      <header className="topbar">
        <button className="back" onClick={onExit} aria-label="처음으로">
          ‹
        </button>
        <span className="topbar-title">대화로 진단 중</span>
        <ProgressBar done={state.answers.length} total={estimateTotal(state.askedIds, state.scores)} />
        {state.answers.length > 0 && (
          <button
            type="button"
            className="undo-btn"
            disabled={typing}
            onClick={undoLastAnswer}
            aria-label="이전 질문으로 돌아가기"
          >
            ↺ 이전 질문
          </button>
        )}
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
                음… 반반인데? 🤔 (다른 각도로 한 번 더 물어봐줘)
              </button>
            )}
          </div>
        }
      />
    </div>
  )
}
