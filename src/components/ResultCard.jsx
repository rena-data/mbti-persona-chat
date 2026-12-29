import { useState } from 'react'
import { MATCH, PERSONAS, VALID_MBTI_TYPES, getTemperament } from '../lib/personas.js'
import { axisDetails } from '../lib/diagnosis.js'
import { buildInviteUrl } from '../lib/compatibility.js'
import { downloadShareCard } from '../lib/shareCard.js'
import { trackEvent } from '../lib/analytics.js'
import PersonaEmblem from './PersonaEmblem.jsx'

// 결과: 유형 + 기질 테마 + 양극 스펙트럼 바(E ◀━━●━━▶ I) + 근거 + HTML5 Canvas PNG 공유 카드 + 친구 궁합 초대
export default function ResultCard({
  mbti,
  scores,
  answers,
  uncertainAxes = [],
  invitedPartnerType = null,
  invitedFromName = '',
  onNext,
  onRetry,
  onOpenCompatibility,
}) {
  const p = PERSONAS[mbti]
  const temp = getTemperament(mbti)
  const details = axisDetails(scores, answers, mbti)
  const [copied, setCopied] = useState(false)
  const [inviteCopied, setInviteCopied] = useState(false)
  const [downloaded, setDownloaded] = useState(false)
  const [showCompatPicker, setShowCompatPicker] = useState(false)

  function share() {
    const text = `수다 떨듯 대화로 알아본 내 MBTI는 ${mbti} (${temp.label})! 너도 해봐`
    const url = window.location.origin
    if (navigator.share) {
      navigator.share({ title: 'MBTI Persona Chat', text, url }).catch(() => {})
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(`${text} ${url}`).then(() => {
        setCopied(true)
        setTimeout(() => setCopied(false), 1500)
      })
    }
  }

  function copyInviteLink() {
    const url = buildInviteUrl(window.location.origin, mbti)
    const text = `내 MBTI는 ${mbti} (${p.name})! 1~2분 진단하고 우리 궁합 리포트 같이 보자`
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).then(() => {
        trackEvent('pair_invite_copy', { mbti })
        setInviteCopied(true)
        setTimeout(() => setInviteCopied(false), 1800)
      })
    } else if (navigator.share) {
      navigator.share({ title: 'MBTI 궁합 비교 초대', text, url }).catch(() => {})
    }
  }

  function saveCardImage() {
    downloadShareCard({ mbti, details })
    trackEvent('share_card_download', { mbti })
    setDownloaded(true)
    setTimeout(() => setDownloaded(false), 1800)
  }

  const invitedLabel = invitedFromName
    ? `${invitedFromName}(${invitedPartnerType})`
    : `${invitedPartnerType} 유형`

  return (
    <div className="page-shell result-layout">
      <div className="card result-hero-card">
        <div className="hero-badge-row">
          <span className="temperament-pill">
            {temp.code} · {temp.label}
          </span>
          <span className="temperament-sub">{temp.subtitle}</span>
        </div>

        <div className="result-identity">
          <PersonaEmblem type={mbti} size={68} />
          <div>
            <p className="result-eyebrow">대화로 알아본 너의 유형</p>
            <h1 className="result-type">{mbti}</h1>
          </div>
        </div>

        <p className="result-blurb">{p.blurb}</p>

        {invitedPartnerType && onOpenCompatibility && (
          <div className="result-invite-callout" role="status">
            <div className="result-invite-callout-top">
              <PersonaEmblem type={invitedPartnerType} size={36} />
              <div>
                <strong>{invitedLabel} 친구와의 궁합 리포트 준비 완료!</strong>
                <p className="hint">
                  {mbti} × {invitedPartnerType} 케미 점수와 듀얼 AI 페르소나 토크를 바로 확인해보세요.
                </p>
              </div>
            </div>
            <button
              type="button"
              className="primary"
              onClick={() => onOpenCompatibility(invitedPartnerType)}
            >
              {invitedPartnerType} 친구와 궁합 리포트 보기 →
            </button>
          </div>
        )}

        {uncertainAxes.length > 0 && (
          <div className="uncertain-note" role="status">
            <strong>균형 축 감지:</strong> {uncertainAxes.join(', ')} 축은 양쪽 성향이 50:50으로 나타났어요.
            상황에 따라 유연하게 오가는 타입일 수 있어요.
          </div>
        )}

        <div className="result-actions">
          <button className="primary" onClick={onNext}>
            내 유형 · 궁합 AI 친구 만나러 가기 →
          </button>

          <button type="button" className="secondary invite-cta-btn" onClick={copyInviteLink}>
            {inviteCopied ? '궁합 비교 링크 복사 완료 ✓ (?pair=' + mbti + ')' : '친구에게 궁합 비교 링크 보내기'}
          </button>

          {onOpenCompatibility && (
            <div className="compat-quick-wrap">
              <button
                type="button"
                className="secondary small-btn"
                onClick={() => setShowCompatPicker((v) => !v)}
                aria-expanded={showCompatPicker}
              >
                {showCompatPicker ? '궁합 비교 유형 선택 닫기 ▲' : '다른 유형과 궁합 비교 ▼'}
              </button>
              {showCompatPicker && (
                <div className="type-grid compat-type-grid" role="group" aria-label="궁합 비교할 MBTI 선택">
                  {VALID_MBTI_TYPES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      className={`type-cell ${t === (invitedPartnerType || MATCH[mbti]) ? 'has-history' : ''}`}
                      onClick={() => onOpenCompatibility(t)}
                    >
                      <PersonaEmblem type={t} size={24} />
                      <strong>{t}</strong>
                      <small>{PERSONAS[t].name}</small>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="result-sub-actions">
            <button className="secondary" onClick={saveCardImage}>
              {downloaded ? 'PNG 카드 저장 완료 ✓' : '결과 카드 이미지 저장 (PNG)'}
            </button>
            <button className="secondary" onClick={share}>
              {copied ? '링크 복사됨 ✓' : '링크 공유하기'}
            </button>
          </div>
          <button className="ghost-btn" onClick={onRetry}>
            다시 테스트하기
          </button>
        </div>
      </div>

      <div className="card result-detail-card">
        <h2 className="section-title">4축 양극 스펙트럼</h2>
        <div className="spectrum-list">
          {details.map((d) => {
            const leftActive = !d.uncertain && d.dominant === d.poles[0]
            const rightActive = !d.uncertain && d.dominant === d.poles[1]
            return (
              <div key={d.key} className="spectrum-row">
                <div className="spectrum-head">
                  <span className={`spectrum-pole ${leftActive ? 'active' : ''}`}>{d.poles[0]}</span>
                  <span className="spectrum-meta">
                    {d.uncertain ? '균형 · 50%' : `${d.dominant} 우세 · ${d.pct}%`}
                  </span>
                  <span className={`spectrum-pole ${rightActive ? 'active' : ''}`}>{d.poles[1]}</span>
                </div>
                <div
                  className="spectrum-track"
                  role="img"
                  aria-label={`${d.poles[0]} 대 ${d.poles[1]} 스펙트럼, ${d.uncertain ? '균형 50%' : `${d.dominant} ${d.pct}%`}`}
                >
                  <span className="spectrum-arrow left" aria-hidden="true">
                    ◀
                  </span>
                  <div className="spectrum-rail">
                    <div className="spectrum-center-tick" />
                    <div
                      className="spectrum-range"
                      style={{
                        left: `${Math.min(50, d.position)}%`,
                        width: `${Math.abs(d.position - 50)}%`,
                      }}
                    />
                    <div className="spectrum-dot" style={{ left: `${d.position}%` }} />
                  </div>
                  <span className="spectrum-arrow right" aria-hidden="true">
                    ▶
                  </span>
                </div>
              </div>
            )
          })}
        </div>
        <p className="hint">중앙에 가까울수록 두 성향을 유연하게 함께 쓰는 경향이에요.</p>

        <h2 className="section-title">이렇게 판단했어</h2>
        <ul className="reasons">
          {answers.map((ans, i) => (
            <li key={i}>{ans.reason}</li>
          ))}
        </ul>

        <p className="hint">
          MBTI는 절대적 분류가 아니라 <b>경향</b>이에요. 답변과 다르게 느껴지면 언제든 다시 진단할 수 있어요.
        </p>
      </div>
    </div>
  )
}
