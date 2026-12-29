import { useState } from 'react'
import { PERSONAS, getTemperament } from '../lib/personas.js'
import { intimacyLevel, levelName, turnsToNextLevel } from '../lib/storage.js'
import { trackEvent } from '../lib/analytics.js'
import PersonaEmblem from './PersonaEmblem.jsx'

// 재방문 홈 — 내 유형·친구·친밀도 + 저장된 친구 전환 + "내 강점 미션 트래커" 체크리스트
export default function Home({
  state,
  onContinue,
  onSwitchPersona,
  onRepick,
  onOpenCompatibility,
  onRestart,
  onToggleMission,
  onAddMission,
  onDeleteMission,
}) {
  const [newMission, setNewMission] = useState('')
  const p = state.persona ? PERSONAS[state.persona.type] : null
  const userTemp = getTemperament(state.mbti)
  const lv = intimacyLevel(state.intimacyTurns)
  const remaining = turnsToNextLevel(state.intimacyTurns)
  const progressPct = lv >= 5 ? 100 : Math.round(((state.intimacyTurns % 6) / 6) * 100)

  const missions = state.missions || []
  const doneCount = missions.filter((m) => m.done).length
  const missionPct = missions.length ? Math.round((doneCount / missions.length) * 100) : 0

  const savedFriendTypes = Object.keys(state.personaMessagesByType || {}).filter(
    (t) => PERSONAS[t] && (state.personaMessagesByType[t]?.length || 0) > 0
  )

  function submitMission(e) {
    e.preventDefault()
    const text = newMission.trim()
    if (!text) return
    onAddMission(text)
    trackEvent('mission_add', { aspect: '직접 추가', count: 1 })
    setNewMission('')
  }

  return (
    <div className="page-shell home-layout">
      <div className="card home-profile-card">
        <div className="hero-badge-row">
          <span className="temperament-pill">
            {userTemp.code} · {userTemp.label}
          </span>
          <span className="temperament-sub">다시 왔구나! 반가워</span>
        </div>

        <div className="result-identity">
          <PersonaEmblem type={state.mbti} size={62} />
          <div>
            <p className="result-eyebrow">나의 MBTI</p>
            <h1 className="result-type">{state.mbti}</h1>
          </div>
        </div>

        {p && (
          <div className="home-friend">
            <PersonaEmblem type={state.persona.type} size={46} />
            <div className="home-friend-info">
              <div className="home-friend-top">
                <b>
                  {p.name} ({state.persona.type})
                </b>
                <span className="level-badge">
                  Lv.{lv} {levelName(lv)}
                </span>
              </div>
              <div className="mini-progress">
                <div className="mini-progress-fill" style={{ width: `${progressPct}%` }} />
              </div>
              <p className="hint">
                {lv >= 5 ? '최고 친밀도 달성!' : `다음 레벨까지 ${remaining}턴 · 누적 ${state.intimacyTurns}턴`}
              </p>
            </div>
          </div>
        )}

        {savedFriendTypes.length > 1 && (
          <div className="saved-friends-box">
            <h2 className="section-title">대화 기록이 있는 친구</h2>
            <div className="friend-chip-row">
              {savedFriendTypes.map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`friend-chip ${state.persona?.type === t ? 'active' : ''}`}
                  onClick={() => onSwitchPersona(t)}
                >
                  <PersonaEmblem type={t} size={22} />
                  <span>
                    {PERSONAS[t].name} ({t})
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {state.aspectHistory?.length > 0 && (
          <p className="hint">
            최근 코칭 받은 관점: {[...new Set(state.aspectHistory)].slice(-4).join(' · ')}
          </p>
        )}

        <div className="home-actions">
          {p && (
            <button className="primary" onClick={onContinue}>
              {p.name}랑 이어서 대화하기 →
            </button>
          )}
          <button className="secondary" onClick={onRepick}>
            다른 친구 고르기
          </button>
          {onOpenCompatibility && (
            <button className="secondary" onClick={() => onOpenCompatibility()}>
              다른 유형과 궁합 리포트 보기
            </button>
          )}
          <button className="ghost-btn" onClick={onRestart}>
            처음부터 다시 진단하기
          </button>
        </div>
      </div>

      <div className="card mission-card">
        <div className="mission-head">
          <div>
            <p className="result-eyebrow">STRENGTH MISSION TRACKER</p>
            <h2 className="mission-title">내 강점 미션 트래커</h2>
          </div>
          <span className="mission-score">
            {doneCount}/{missions.length} 완료 ({missionPct}%)
          </span>
        </div>

        <div className="mini-progress">
          <div className="mini-progress-fill" style={{ width: `${missionPct}%` }} />
        </div>

        <form className="mission-form" onSubmit={submitMission}>
          <input
            value={newMission}
            onChange={(e) => setNewMission(e.target.value)}
            placeholder="오늘 실천할 나만의 강점 미션 추가..."
            maxLength={120}
            aria-label="강점 미션 입력"
          />
          <button type="submit" disabled={!newMission.trim()}>
            추가
          </button>
        </form>

        {missions.length === 0 ? (
          <div className="mission-empty">
            <p>아직 저장된 강점 미션이 없어요.</p>
            <p className="hint">
              AI 친구와의 대화에서 <b>사회생활 · 인간관계 · 연애 · 일·공부</b> 관점 칩을 누르면 실천 팁이 여기에
              자동으로 쌓여요!
            </p>
          </div>
        ) : (
          <ul className="mission-list">
            {missions.map((m) => (
              <li key={m.id} className={`mission-item ${m.done ? 'done' : ''}`}>
                <label className="mission-check">
                  <input
                    type="checkbox"
                    checked={Boolean(m.done)}
                    onChange={() => {
                      onToggleMission(m.id)
                      trackEvent('mission_toggle', { done: !m.done })
                    }}
                  />
                  <span className="mission-body">
                    <span className="mission-tag">
                      {m.aspect}
                      {m.personaType ? ` · ${m.personaType}` : ''}
                    </span>
                    <span className="mission-text">{m.text}</span>
                  </span>
                </label>
                <button
                  type="button"
                  className="mission-del"
                  onClick={() => onDeleteMission(m.id)}
                  aria-label="미션 삭제"
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
