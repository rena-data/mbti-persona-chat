import { PERSONAS } from '../lib/personas.js'
import { intimacyLevel, levelName } from '../lib/storage.js'

// 재방문 진입점 — 내 유형·친구·친밀도 레벨 — 설계서 §2
export default function Home({ state, onContinue, onRepick, onRestart }) {
  const p = state.persona ? PERSONAS[state.persona.type] : null
  const lv = intimacyLevel(state.intimacyTurns)
  return (
    <div className="card home">
      <p className="result-eyebrow">다시 왔구나! 반가워 👋</p>
      <h1 className="result-type">
        {PERSONAS[state.mbti].emoji} {state.mbti}
      </h1>
      {p && (
        <div className="home-friend">
          <span className="pick-emoji">{p.emoji}</span>
          <div>
            <b>
              {p.name} ({state.persona.type})
            </b>
            <p className="hint">
              친밀도 Lv.{lv} · {levelName(lv)}
            </p>
          </div>
        </div>
      )}
      {state.aspectHistory?.length > 0 && (
        <p className="hint">최근 코칭 받은 관점: {[...new Set(state.aspectHistory)].slice(-3).join(' · ')}</p>
      )}
      <div className="home-actions">
        {p && (
          <button className="primary" onClick={onContinue}>
            {p.name}랑 이어서 대화하기
          </button>
        )}
        <button onClick={onRepick}>다른 친구 고르기</button>
        <button className="ghost" onClick={onRestart}>
          처음부터 다시 진단하기
        </button>
      </div>
    </div>
  )
}
