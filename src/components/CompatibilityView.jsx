import { useEffect, useMemo, useRef, useState } from 'react'
import { PERSONAS, VALID_MBTI_TYPES } from '../lib/personas.js'
import {
  analyzeCompatibility,
  buildInviteUrl,
  buildPairReportUrl,
} from '../lib/compatibility.js'
import { downloadCompatibilityCard } from '../lib/shareCard.js'
import { fetchDualPersonaTalk } from '../lib/api.js'
import { trackEvent } from '../lib/analytics.js'
import PersonaEmblem from './PersonaEmblem.jsx'

export default function CompatibilityView({
  typeA,
  typeB,
  fromName = '',
  hasOwnDiagnosis = true,
  onChangePartner,
  onBack,
  onStartChat,
  onStartDiagnosis,
}) {
  const report = useMemo(() => analyzeCompatibility(typeA, typeB), [typeA, typeB])
  const [turns, setTurns] = useState(report.dualTalk)
  const [talkSource, setTalkSource] = useState('local') // 'local' | 'ai'
  const [talkLoading, setTalkLoading] = useState(false)
  const [talkHint, setTalkHint] = useState('')
  const [showPicker, setShowPicker] = useState(false)
  const [copiedPair, setCopiedPair] = useState(false)
  const [copiedInvite, setCopiedInvite] = useState(false)
  const [downloaded, setDownloaded] = useState(false)
  const abortRef = useRef(null)

  useEffect(() => {
    abortRef.current?.abort()
    setTurns(report.dualTalk)
    setTalkSource('local')
    setTalkLoading(false)
    setTalkHint('')
    trackEvent('compatibility_view', { pair: `${typeA}-${typeB}`, score: report.score })
  }, [typeA, typeB, report])

  useEffect(() => {
    return () => abortRef.current?.abort()
  }, [])

  function copyText(text, onDone) {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(onDone).catch(() => {})
    }
  }

  function copyPairLink() {
    const url = buildPairReportUrl(window.location.origin, typeA, typeB)
    copyText(url, () => {
      trackEvent('compatibility_link_copy', { pair: `${typeA}-${typeB}` })
      setCopiedPair(true)
      setTimeout(() => setCopiedPair(false), 1800)
    })
  }

  function copyInviteLink() {
    const url = buildInviteUrl(window.location.origin, typeA)
    copyText(url, () => {
      trackEvent('pair_invite_copy', { mbti: typeA })
      setCopiedInvite(true)
      setTimeout(() => setCopiedInvite(false), 1800)
    })
  }

  function saveCard() {
    downloadCompatibilityCard(report)
    trackEvent('compatibility_card_download', { pair: `${typeA}-${typeB}` })
    setDownloaded(true)
    setTimeout(() => setDownloaded(false), 1800)
  }

  async function regenerateDualTalk() {
    if (talkLoading) return
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setTalkLoading(true)
    setTalkHint('')
    try {
      const data = await fetchDualPersonaTalk({ typeA, typeB, signal: controller.signal })
      setTurns(data.turns)
      const isLive = data.meta && data.meta.isMock === false
      setTalkSource(isLive ? 'ai' : 'local')
      setTalkHint(isLive ? 'AI 페르소나가 방금 나눈 따끈한 티키타카예요.' : '오프라인 페르소나 모드로 대화를 불러왔어요.')
      trackEvent('dual_talk_generate', { pair: `${typeA}-${typeB}`, live: Boolean(isLive) })
    } catch (err) {
      if (err?.name === 'AbortError') return
      setTurns(report.dualTalk)
      setTalkSource('local')
      setTalkHint('네트워크 연결이 불안정해 기본 케미 토크를 보여드려요.')
    } finally {
      setTalkLoading(false)
    }
  }

  const partnerLabel = fromName ? `${fromName} (${typeB})` : `${report.personaB.name} (${typeB})`

  return (
    <div className="page-shell compat-layout">
      <div className="card compat-hero-card">
        <div className="hero-badge-row">
          <span className="temperament-pill">2-PERSON CHEMISTRY REPORT</span>
          {report.isBestMatch && <span className="mini-badge">공식 찰떡 궁합</span>}
          {report.isSameType && <span className="mini-badge">거울 소울 트윈</span>}
        </div>

        <div className="compat-duo-stage" aria-label={`${typeA}와 ${typeB} 듀얼 엠블럼`}>
          <div className="compat-person">
            <PersonaEmblem type={typeA} size={64} />
            <strong className="compat-type-code">{typeA}</strong>
            <span className="compat-person-name">
              {report.personaA.name} · {report.temperamentA.code}
            </span>
          </div>

          <span className="compat-cross" aria-hidden="true">
            ×
          </span>

          <div className="compat-person">
            <PersonaEmblem type={typeB} size={64} />
            <strong className="compat-type-code">{typeB}</strong>
            <span className="compat-person-name">
              {partnerLabel} · {report.temperamentB.code}
            </span>
          </div>
        </div>

        <div className="compat-score-box">
          <div className="compat-score-head">
            <div>
              <p className="result-eyebrow">CHEMISTRY SCORE</p>
              <h1 className="compat-archetype">{report.archetype}</h1>
              <p className="temperament-sub">{report.temperamentSubtitle}</p>
            </div>
            <div className="compat-score-num" aria-label={`궁합 점수 ${report.score}퍼센트`}>
              {report.score}
              <span>%</span>
            </div>
          </div>

          <div
            className="compat-gauge-track"
            role="progressbar"
            aria-valuenow={report.score}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="궁합 게이지"
          >
            <div className="compat-gauge-fill" style={{ width: `${report.score}%` }} />
          </div>
        </div>

        <div className="compat-switcher">
          <button
            type="button"
            className="secondary small-btn"
            onClick={() => setShowPicker((v) => !v)}
            aria-expanded={showPicker}
          >
            {showPicker ? '상대 유형 선택 닫기 ▲' : '다른 유형과 궁합 비교하기 ▼'}
          </button>

          {showPicker && (
            <div className="type-grid compat-type-grid" role="group" aria-label="비교할 상대 MBTI 유형 선택">
              {VALID_MBTI_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`type-cell ${t === typeB ? 'has-history' : ''}`}
                  onClick={() => {
                    onChangePartner(t)
                    setShowPicker(false)
                  }}
                >
                  <PersonaEmblem type={t} size={26} />
                  <strong>{t}</strong>
                  <small>{PERSONAS[t].name}</small>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="result-actions">
          {hasOwnDiagnosis ? (
            <button type="button" className="primary" onClick={() => onStartChat(typeB)}>
              {report.personaB.name} ({typeB})와 1:1 대화하러 가기 →
            </button>
          ) : (
            <button type="button" className="primary" onClick={onStartDiagnosis}>
              내 MBTI도 1분 대화로 진단해보기 →
            </button>
          )}

          <div className="result-sub-actions">
            <button type="button" className="secondary" onClick={saveCard}>
              {downloaded ? 'PNG 저장 완료 ✓' : '궁합 카드 저장 (PNG)'}
            </button>
            <button type="button" className="secondary" onClick={copyPairLink}>
              {copiedPair ? '궁합 링크 복사됨 ✓' : '궁합 링크 공유'}
            </button>
          </div>

          <button type="button" className="secondary" onClick={copyInviteLink}>
            {copiedInvite ? '친구 초대 링크 복사됨 ✓' : `내 유형(${typeA}) 초대 링크 보내기`}
          </button>

          <button type="button" className="ghost-btn" onClick={onBack}>
            ← 이전 화면으로 돌아가기
          </button>
        </div>
      </div>

      <div className="card compat-detail-card">
        <section className="compat-section">
          <div className="compat-sec-head">
            <h2 className="section-title">시너지 포인트 3</h2>
            <span className="hint">잘 맞는 이유</span>
          </div>
          <div className="compat-card-list">
            {report.synergies.map((s, idx) => (
              <div key={idx} className="compat-insight-item synergy">
                <div className="compat-insight-title">
                  <span className="compat-index">0{idx + 1}</span>
                  <strong>{s.title}</strong>
                </div>
                <p>{s.detail}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="compat-section">
          <div className="compat-sec-head">
            <h2 className="section-title">주의할 포인트 & 해결 팁 2</h2>
            <span className="hint">오래가는 비결</span>
          </div>
          <div className="compat-card-list">
            {report.frictions.map((f, idx) => (
              <div key={idx} className="compat-insight-item friction">
                <div className="compat-insight-title">
                  <span className="compat-index warn">!</span>
                  <strong>{f.point}</strong>
                </div>
                <p>
                  <b>해결 팁:</b> {f.tip}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="compat-section">
          <div className="compat-sec-head">
            <div>
              <h2 className="section-title">듀얼 AI 페르소나 케미 토크</h2>
              <p className="hint">
                {report.personaA.name}({typeA}) × {report.personaB.name}({typeB})의 4턴 티키타카
              </p>
            </div>
            <button
              type="button"
              className="undo-btn"
              onClick={regenerateDualTalk}
              disabled={talkLoading}
            >
              {talkLoading ? '대화 생성 중…' : '↻ AI 티키타카 새로 듣기'}
            </button>
          </div>

          <div className="dual-talk-transcript" aria-live="polite">
            {turns.map((turn, idx) => {
              const isRight = idx % 2 === 1
              return (
                <div key={idx} className={`dual-turn ${isRight ? 'right' : 'left'}`}>
                  <PersonaEmblem type={turn.speaker} size={32} />
                  <div className="dual-turn-body">
                    <div className="dual-turn-meta">
                      <strong>{turn.name}</strong>
                      <span>{turn.speaker}</span>
                    </div>
                    <div className="dual-turn-bubble">{turn.text}</div>
                  </div>
                </div>
              )
            })}
          </div>

          {talkHint && (
            <p className="hint">
              {talkSource === 'ai' ? '✨ ' : ''}
              {talkHint}
            </p>
          )}
        </section>
      </div>
    </div>
  )
}
