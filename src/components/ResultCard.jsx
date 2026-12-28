import { useState } from 'react'
import { PERSONAS, getTemperament } from '../lib/personas.js'
import { axisDetails } from '../lib/diagnosis.js'
import { downloadShareCard } from '../lib/shareCard.js'
import { trackEvent } from '../lib/analytics.js'
import PersonaEmblem from './PersonaEmblem.jsx'

// 결과: 유형 + 기질 테마 + 양극 스펙트럼 바(E ◀━━●━━▶ I) + 근거 + HTML5 Canvas PNG 공유 카드
export default function ResultCard({ mbti, scores, answers, uncertainAxes = [], onNext, onRetry }) {
  const p = PERSONAS[mbti]
  const temp = getTemperament(mbti)
  const details = axisDetails(scores, answers, mbti)
  const [copied, setCopied] = useState(false)
  const [downloaded, setDownloaded] = useState(false)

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

  function saveCardImage() {
    downloadShareCard({ mbti, details })
    trackEvent('share_card_download', { mbti })
    setDownloaded(true)
    setTimeout(() => setDownloaded(false), 1800)
  }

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
