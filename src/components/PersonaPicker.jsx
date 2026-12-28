import { PERSONAS, MATCH, getTemperament } from '../lib/personas.js'
import PersonaEmblem from './PersonaEmblem.jsx'

// 같은 유형 / 궁합 유형 친구 선택 + Lv.3 전체 유형 해금 + 기존 대화 배지 표시
export default function PersonaPicker({ mbti, onPick, onRetry, level = 1, messagesByType = {} }) {
  const options = [
    { kind: 'same', type: mbti, label: '나랑 같은 유형', desc: '누구보다 내 사고방식을 빠르게 이해해줄 친구' },
    { kind: 'match', type: MATCH[mbti], label: '나랑 궁합 유형', desc: '나와 다른 시선으로 균형을 맞춰줄 단짝 친구' },
  ]
  const unlocked = level >= 3

  return (
    <div className="page-shell single-wide">
      <div className="card picker-card">
        <p className="result-eyebrow">내 유형: {mbti}</p>
        <h1 className="pick-title">어떤 AI 페르소나 친구와 얘기해볼래?</h1>
        <p className="hint">친구별로 대화 기록이 따로 저장돼요. 언제든 오가며 대화할 수 있어요.</p>

        <div className="pick-grid">
          {options.map((o) => {
            const p = PERSONAS[o.type]
            const temp = getTemperament(o.type)
            const savedCount = (messagesByType[o.type] || []).filter((m) => m.role === 'user').length
            return (
              <button key={o.kind} className="pick-card" onClick={() => onPick(o)}>
                <div className="pick-card-top">
                  <PersonaEmblem type={o.type} size={48} />
                  <span className="mini-badge">
                    {temp.code} · {o.label}
                  </span>
                </div>
                <span className="pick-type">
                  {o.type} · {p.name}
                </span>
                <span className="pick-desc">{o.desc}</span>
                {savedCount > 0 && <span className="saved-pill">이전 대화 {savedCount}턴 이어가기</span>}
              </button>
            )
          })}
        </div>

        <p className="hint">궁합은 재미로 알려진 짝 기준이에요. 언제든 다른 친구로 바꿀 수 있어요.</p>

        {unlocked ? (
          <>
            <h2 className="section-title">해금된 16유형 친구들 — 아무 유형이나 골라봐</h2>
            <div className="type-grid">
              {Object.keys(PERSONAS).map((t) => {
                const hasHistory = (messagesByType[t] || []).some((m) => m.role === 'user')
                return (
                  <button
                    key={t}
                    className={`type-cell ${hasHistory ? 'has-history' : ''}`}
                    onClick={() => onPick({ kind: 'free', type: t })}
                  >
                    <PersonaEmblem type={t} size={32} />
                    <b>{t}</b>
                    <small>{PERSONAS[t].name}</small>
                  </button>
                )
              })}
            </div>
          </>
        ) : (
          <div className="lock-banner">
            친밀도 <strong>Lv.3</strong>이 되면 16유형 전체 친구를 모두 만날 수 있어요. (현재 Lv.{level})
          </div>
        )}

        <button className="ghost-btn" onClick={onRetry}>
          다시 테스트하러 갈래
        </button>
      </div>
    </div>
  )
}
