import { PERSONAS, MATCH } from '../lib/personas.js'

// 같은 유형 / 궁합 유형 친구 선택 — 설계서 §5
export default function PersonaPicker({ mbti, onPick, onRetry }) {
  const options = [
    { kind: 'same', type: mbti, label: '나랑 같은 유형', desc: '누구보다 내 마음을 알아줄 친구' },
    { kind: 'match', type: MATCH[mbti], label: '나랑 궁합 유형', desc: '나와 달라서 더 잘 맞는다는 친구' },
  ]
  return (
    <div className="card">
      <h1 className="pick-title">어떤 친구랑 얘기해볼래?</h1>
      <div className="pick-grid">
        {options.map((o) => {
          const p = PERSONAS[o.type]
          return (
            <button key={o.kind} className="pick-card" onClick={() => onPick(o)}>
              <span className="pick-emoji">{p.emoji}</span>
              <span className="pick-type">
                {o.type} · {p.name}
              </span>
              <span className="pick-label">{o.label}</span>
              <span className="pick-desc">{o.desc}</span>
            </button>
          )
        })}
      </div>
      <p className="hint">궁합은 재미로 알려진 짝 기준이에요. 언제든 다른 친구로 바꿀 수 있어요.</p>
      <button className="secondary" onClick={onRetry}>
        다시 테스트하러 갈래
      </button>
    </div>
  )
}
