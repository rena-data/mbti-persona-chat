import { ASPECTS } from '../lib/personas.js'

// 관점 칩 — 특성 설명·강점 코칭 트리거 (on-demand, 유저 주도) — 설계서 §5
export default function AspectChips({ onPick, disabled }) {
  return (
    <div className="chips" role="group" aria-label="관점 선택">
      {ASPECTS.map((a) => (
        <button key={a} className="chip" disabled={disabled} onClick={() => onPick(a)}>
          {a}
        </button>
      ))}
    </div>
  )
}
