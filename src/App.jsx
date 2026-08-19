import { useEffect, useState } from 'react'
import { initialState, intimacyLevel, loadState, saveState, resetState } from './lib/storage.js'
import { axisConfidence } from './lib/diagnosis.js'
import { PERSONAS } from './lib/personas.js'
import DiagnosisScreen from './components/DiagnosisScreen.jsx'
import PersonaChatScreen from './components/PersonaChatScreen.jsx'
import ResultCard from './components/ResultCard.jsx'
import PersonaPicker from './components/PersonaPicker.jsx'
import Home from './components/Home.jsx'

export default function App() {
  const [state, setState] = useState(() => {
    const s = loadState()
    // 재방문 진입점: 페르소나 대화까지 갔던 유저는 Home으로 (설계서 §2)
    if (s.phase === 'personaChat' && s.mbti && s.persona) return { ...s, phase: 'home' }
    return s
  })

  useEffect(() => saveState(state), [state])

  // phase를 URL 경로로 반영 — 배포 후 Vercel Analytics 페이지뷰로 완주율 퍼널 측정용 (기획서 KPI)
  useEffect(() => {
    const path = state.phase === 'intro' ? '/' : `/${state.phase}`
    if (window.location.pathname !== path) window.history.replaceState(null, '', path)
  }, [state.phase])

  const update = (patch) => setState((s) => ({ ...s, ...patch }))

  // 진단 상태만 초기화하고 재진단 (페르소나·친밀도는 유지)
  function retryDiagnosis() {
    const { diagMessages, askedIds, answers, scores, mbti } = initialState
    update({ diagMessages, askedIds, answers, scores, mbti, phase: 'diagnosis' })
  }

  function pickPersona(o) {
    const p = PERSONAS[o.type]
    const hello =
      o.kind === 'same'
        ? `안녕! 나는 ${p.name}, 너랑 같은 ${o.type}야 ${p.emoji} 같은 유형끼리 통하는 거, 지금부터 확인해보자 ㅎㅎ`
        : o.kind === 'match'
          ? `안녕! 나는 ${p.name}, ${o.type}야 ${p.emoji} 우리가 궁합 짝꿍이라며? 나랑 너는 어디가 잘 맞는지 궁금하다!`
          : `안녕! 나는 ${p.name}, ${o.type}야 ${p.emoji} 새로운 유형 친구가 궁금해서 왔구나? 잘 왔어, 반가워!`
    update({
      persona: { type: o.type, kind: o.kind },
      personaMessages: [
        { role: 'model', text: hello },
        { role: 'model', text: '아래 칩에서 궁금한 관점(사회생활·인간관계·연애·일)을 골라도 되고, 아무 얘기나 걸어줘도 돼!' },
      ],
      phase: 'personaChat',
    })
  }

  switch (state.phase) {
    case 'diagnosis':
      return <DiagnosisScreen state={state} update={update} onExit={() => update({ phase: 'intro' })} />
    case 'result':
      return (
        <ResultCard
          mbti={state.mbti}
          confidence={axisConfidence(state.scores, state.answers)}
          answers={state.answers}
          onNext={() => update({ phase: 'personaPick' })}
          onRetry={retryDiagnosis}
        />
      )
    case 'personaPick':
      return (
        <PersonaPicker
          mbti={state.mbti}
          onPick={pickPersona}
          onRetry={retryDiagnosis}
          level={intimacyLevel(state.intimacyTurns)}
        />
      )
    case 'personaChat':
      return <PersonaChatScreen state={state} update={update} onHome={() => update({ phase: 'home' })} />
    case 'home':
      return (
        <Home
          state={state}
          onContinue={() => update({ phase: 'personaChat' })}
          onRepick={() => update({ phase: 'personaPick' })}
          onRestart={() => setState(resetState())}
        />
      )
    default:
      return (
        <div className="card intro">
          <p className="result-eyebrow">지루한 60문항 테스트, 안녕 👋</p>
          <h1>
            수다 떨듯
            <br />
            MBTI 알아보기
          </h1>
          <p className="intro-desc">
            챗봇 친구랑 <b>몇 마디 대화</b>하면 유형이 나와요.
            <br />
            결과가 나오면 <b>내 유형·궁합 유형 AI 친구</b>와
            <br />
            수다 떨며 강점 코칭까지 받아보세요.
          </p>
          <button className="primary" onClick={() => update({ phase: 'diagnosis' })}>
            {state.askedIds.length > 0 ? '진단 이어서 하기' : '대화로 시작하기'}
          </button>
          <p className="hint">답변은 이 브라우저에만 저장돼요.</p>
        </div>
      )
  }
}
