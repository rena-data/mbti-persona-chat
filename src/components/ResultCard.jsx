import { AXES } from '../lib/questions.js'
import { PERSONAS } from '../lib/personas.js'

// 결과: 유형 + 해석 + 근거(답변 인용) + 축별 확신도 — 설계서 §4 "신뢰 주는 결과"
export default function ResultCard({ mbti, confidence, answers, onNext, onRetry }) {
  const p = PERSONAS[mbti]
  return (
    <div className="card result">
      <p className="result-eyebrow">대화로 알아본 너의 유형은</p>
      <h1 className="result-type">
        {p.emoji} {mbti}
      </h1>
      <p className="result-blurb">{p.blurb}</p>

      <h2 className="section-title">축별 확신도</h2>
      <div className="axis-list">
        {AXES.map((a) => {
          const pct = Math.round((confidence[a.key] || 0) * 100)
          return (
            <div key={a.key} className="axis-row">
              <span className="axis-poles">
                {a.poles[0]} · {a.poles[1]}
              </span>
              <div className="axis-track">
                <div className="axis-fill" style={{ width: `${pct}%` }} />
              </div>
              <span className="axis-pct">{pct}%</span>
            </div>
          )
        })}
      </div>
      <p className="hint">확신도가 낮은 축은 답변이 양쪽 성향을 오간 부분이에요.</p>

      <h2 className="section-title">이렇게 판단했어</h2>
      <ul className="reasons">
        {answers.map((ans, i) => (
          <li key={i}>{ans.reason}</li>
        ))}
      </ul>

      <p className="hint">
        MBTI는 절대적 분류가 아니라 <b>경향</b>이에요. 답변과 다르게 느껴지면 다시 진단해도 좋아요.
      </p>

      <button className="primary" onClick={onNext}>
        내 유형 친구 만나러 가기 →
      </button>
      <button className="secondary" onClick={onRetry}>
        다시 테스트하기
      </button>
    </div>
  )
}
