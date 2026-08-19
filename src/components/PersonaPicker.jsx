import { PERSONAS, MATCH } from '../lib/personas.js'

// 같은 유형 / 궁합 유형 친구 선택 + Lv.3 전체 유형 해금 — 설계서 §5, 기획서 Phase 2
export default function PersonaPicker({ mbti, onPick, onRetry, level = 1 }) {
  const options = [
    { kind: 'same', type: mbti, label: '나랑 같은 유형', desc: '누구보다 내 마음을 알아줄 친구' },
    { kind: 'match', type: MATCH[mbti], label: '나랑 궁합 유형', desc: '나와 달라서 더 잘 맞는다는 친구' },
  ]
  const unlocked = level >= 3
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
      {unlocked ? (
        <>
          <h2 className="section-title">🎉 해금된 친구들 — 아무 유형이나 골라봐</h2>
          <div className="type-grid">
            {Object.keys(PERSONAS).map((t) => (
              <button key={t} className="type-cell" onClick={() => onPick({ kind: 'free', type: t })}>
                <span>{PERSONAS[t].emoji}</span>
                <b>{t}</b>
              </button>
            ))}
          </div>
        </>
      ) : (
        <p className="hint">🔒 친밀도 Lv.3이 되면 다른 유형 친구도 전부 만날 수 있어요. (현재 Lv.{level})</p>
      )}
      <button className="secondary" onClick={onRetry}>
        다시 테스트하러 갈래
      </button>
    </div>
  )
}
