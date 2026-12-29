import { useEffect, useState } from 'react'
import {
  initialState,
  intimacyLevel,
  loadState,
  saveState,
  resetState,
  getPersonaMessages,
} from './lib/storage.js'
import { MATCH, PERSONAS, getTemperamentKey } from './lib/personas.js'
import { parsePairParams } from './lib/compatibility.js'
import { trackEvent } from './lib/analytics.js'
import DiagnosisScreen from './components/DiagnosisScreen.jsx'
import PersonaChatScreen from './components/PersonaChatScreen.jsx'
import ResultCard from './components/ResultCard.jsx'
import CompatibilityView from './components/CompatibilityView.jsx'
import PersonaPicker from './components/PersonaPicker.jsx'
import Home from './components/Home.jsx'
import PersonaEmblem from './components/PersonaEmblem.jsx'
import DebugDrawer from './components/DebugDrawer.jsx'

function createGreetingMessages(o) {
  const p = PERSONAS[o.type]
  const hello =
    o.kind === 'same'
      ? `안녕! 나는 ${p.name}, 너랑 같은 ${o.type}야. 같은 유형끼리 통하는 거, 지금부터 확인해보자 ㅎㅎ`
      : o.kind === 'match'
        ? `안녕! 나는 ${p.name}, ${o.type}야. 우리가 궁합 짝꿍이라며? 나랑 너는 어디가 잘 맞는지 궁금하다!`
        : `안녕! 나는 ${p.name}, ${o.type}야. 새로운 유형 친구가 궁금해서 왔구나? 잘 왔어, 반가워!`
  return [
    { role: 'model', text: hello },
    { role: 'model', text: '아래 칩에서 궁금한 관점(사회생활·인간관계·연애·일·공부)을 골라도 되고, 아무 얘기나 걸어줘도 돼!' },
  ]
}

export default function App() {
  const [state, setState] = useState(() => {
    const s = loadState()
    const pairInfo =
      typeof window !== 'undefined' ? parsePairParams(window.location.search) : { mode: null }

    // ?pair=INTJ-ENFP 직링크 진입 → 2인 궁합 리포트 화면으로 바로 이동
    if (pairInfo.mode === 'pair' && pairInfo.pairTypes) {
      return {
        ...s,
        phase: 'compatibility',
        compatPrimaryType: pairInfo.pairTypes[0],
        compatPartnerType: pairInfo.pairTypes[1],
        invitedPartnerType: pairInfo.pairTypes[0],
        invitedFromName: pairInfo.fromName || '',
      }
    }

    // ?pair=INTJ 초대 링크 진입 → invitedPartnerType 보존 + 진단 유도
    if (pairInfo.mode === 'invite' && pairInfo.partnerType) {
      const nextPhase = s.phase === 'personaChat' && s.mbti && s.persona ? 'home' : s.phase
      return {
        ...s,
        phase: nextPhase,
        invitedPartnerType: pairInfo.partnerType,
        invitedFromName: pairInfo.fromName || '',
      }
    }

    // 재방문 진입점: 페르소나 대화까지 갔던 유저는 Home으로
    if (s.phase === 'personaChat' && s.mbti && s.persona) return { ...s, phase: 'home' }
    return s
  })
  const [lastMeta, setLastMeta] = useState(null)
  const [compatReturnPhase, setCompatReturnPhase] = useState('result')

  const isDebug =
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('debug') === '1'

  useEffect(() => saveState(state), [state])

  // 첫 인트로 진입 트래킹
  useEffect(() => {
    if (state.phase === 'intro') trackEvent('intro')
  }, [state.phase])

  // 4기질 테마 + 라이트/다크 테마를 document root에 반영
  const activeType =
    state.phase === 'personaChat'
      ? state.persona?.type || state.mbti
      : state.phase === 'compatibility'
        ? state.compatPrimaryType || state.mbti || state.invitedPartnerType
        : state.mbti || state.invitedPartnerType || state.persona?.type
  const temperamentKey = getTemperamentKey(activeType)

  useEffect(() => {
    document.documentElement.setAttribute('data-temperament', temperamentKey)
    document.documentElement.setAttribute('data-theme', state.theme || 'light')
  }, [temperamentKey, state.theme])

  // phase를 URL 경로로 반영 (debug 쿼리 보존)
  useEffect(() => {
    const path = state.phase === 'intro' ? '/' : `/${state.phase}`
    const search = window.location.search || ''
    if (window.location.pathname !== path) {
      window.history.replaceState(null, '', `${path}${search}`)
    }
  }, [state.phase])

  const update = (patch) => setState((s) => ({ ...s, ...patch }))

  function toggleTheme() {
    update({ theme: state.theme === 'dark' ? 'light' : 'dark' })
  }

  // 진단 상태만 초기화하고 재진단 (페르소나·친밀도·미션·초대 파트너는 유지)
  function retryDiagnosis() {
    const { diagMessages, askedIds, answers, scores, uncertainAxes, mbti } = initialState
    update({ diagMessages, askedIds, answers, scores, uncertainAxes, mbti, phase: 'diagnosis' })
  }

  function openCompatibility(partnerType = null, primaryOverride = null) {
    const baseType = primaryOverride || state.mbti || 'INTJ'
    const targetPartner =
      partnerType || state.invitedPartnerType || state.compatPartnerType || MATCH[baseType] || 'ENFP'
    setCompatReturnPhase(state.phase === 'compatibility' ? compatReturnPhase : state.phase)
    update({
      compatPrimaryType: primaryOverride || null,
      compatPartnerType: targetPartner,
      phase: 'compatibility',
    })
  }

  // 친구 선택 시 기존 대화 기록(personaMessagesByType)을 보존!
  function pickPersona(o) {
    const existing = getPersonaMessages(state, o.type)
    const messages = existing.length > 0 ? existing : createGreetingMessages(o)
    trackEvent('persona_pick', { personaType: o.type, kind: o.kind, resumed: existing.length > 0 })
    update({
      persona: { type: o.type, kind: o.kind },
      personaMessages: messages,
      personaMessagesByType: {
        ...(state.personaMessagesByType || {}),
        [o.type]: messages,
      },
      phase: 'personaChat',
    })
  }

  function switchPersonaByType(type) {
    const kind = type === state.mbti ? 'same' : 'free'
    pickPersona({ type, kind })
  }

  function toggleMission(id) {
    update({
      missions: (state.missions || []).map((m) => (m.id === id ? { ...m, done: !m.done } : m)),
    })
  }

  function addMission(text) {
    const item = {
      id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      aspect: '직접 추가',
      personaType: state.persona?.type || null,
      text,
      done: false,
      createdAt: Date.now(),
    }
    update({ missions: [item, ...(state.missions || [])].slice(0, 24) })
  }

  function deleteMission(id) {
    update({ missions: (state.missions || []).filter((m) => m.id !== id) })
  }

  let content
  switch (state.phase) {
    case 'diagnosis':
      content = <DiagnosisScreen state={state} update={update} onExit={() => update({ phase: 'intro' })} />
      break
    case 'result':
      content = (
        <ResultCard
          mbti={state.mbti}
          scores={state.scores}
          answers={state.answers}
          uncertainAxes={state.uncertainAxes || []}
          invitedPartnerType={state.invitedPartnerType}
          invitedFromName={state.invitedFromName}
          onNext={() => update({ phase: 'personaPick' })}
          onRetry={retryDiagnosis}
          onOpenCompatibility={(partner) => openCompatibility(partner)}
        />
      )
      break
    case 'compatibility': {
      const typeA = state.compatPrimaryType || state.mbti || 'INTJ'
      const typeB = state.compatPartnerType || state.invitedPartnerType || MATCH[typeA] || 'ENFP'
      const backTarget =
        compatReturnPhase === 'home' && state.mbti
          ? 'home'
          : state.mbti
            ? 'result'
            : 'intro'
      content = (
        <CompatibilityView
          typeA={typeA}
          typeB={typeB}
          fromName={typeB === state.invitedPartnerType ? state.invitedFromName : ''}
          hasOwnDiagnosis={Boolean(state.mbti)}
          onChangePartner={(nextPartner) => update({ compatPartnerType: nextPartner })}
          onBack={() => update({ phase: backTarget, compatPrimaryType: null })}
          onStartChat={(partnerType) => switchPersonaByType(partnerType)}
          onStartDiagnosis={() => update({ phase: 'diagnosis', compatPrimaryType: null })}
        />
      )
      break
    }
    case 'personaPick':
      content = (
        <PersonaPicker
          mbti={state.mbti}
          onPick={pickPersona}
          onRetry={retryDiagnosis}
          level={intimacyLevel(state.intimacyTurns)}
          messagesByType={state.personaMessagesByType || {}}
        />
      )
      break
    case 'personaChat':
      content = (
        <PersonaChatScreen
          state={state}
          update={update}
          onHome={() => update({ phase: 'home' })}
          onSwitchPersona={switchPersonaByType}
          onMeta={setLastMeta}
        />
      )
      break
    case 'home':
      content = (
        <Home
          state={state}
          onContinue={() => update({ phase: 'personaChat' })}
          onSwitchPersona={switchPersonaByType}
          onRepick={() => update({ phase: 'personaPick' })}
          onOpenCompatibility={(partner) => openCompatibility(partner)}
          onRestart={() => setState(resetState(state.theme))}
          onToggleMission={toggleMission}
          onAddMission={addMission}
          onDeleteMission={deleteMission}
        />
      )
      break
    default:
      content = (
        <div className="page-shell intro-layout">
          <div className="card intro-hero">
            <span className="temperament-pill">CONVERSATIONAL MBTI · ZERO-LOGIN</span>
            <h1>
              수다 떨듯
              <br />
              내 MBTI 알아보고
              <br />
              AI 단짝과 코칭까지
            </h1>
            <p className="intro-desc">
              지루한 60문항 설문 대신 <b>12개의 짧은 대화</b>로 4축 성향 스펙트럼을 찾아드려요.
              결과가 나오면 <b>내 유형·궁합 유형 AI 친구</b>와 실시간 스트리밍 대화를 나누며 강점 미션까지 쌓아보세요.
            </p>
            <div className="intro-cta-row">
              <button className="primary" onClick={() => update({ phase: 'diagnosis' })}>
                {state.askedIds.length > 0 ? '진단 이어서 하기 →' : '대화로 1~2분 진단 시작하기 →'}
              </button>
              {state.mbti && state.persona && (
                <button className="secondary" onClick={() => update({ phase: 'home' })}>
                  내 홈({state.mbti})으로 돌아가기
                </button>
              )}
            </div>
            <p className="hint">로그인 없이 브라우저에만 안전하게 저장돼요.</p>
          </div>

          <div className="card intro-showcase" aria-label="4기질 페르소나 미리보기">
            <p className="section-title">4 기질 · 16 페르소나 미리보기</p>
            <div className="showcase-grid">
              {[
                { type: 'INTJ', label: 'NT 분석가', name: '이안', line: '구조부터 정리해줄게.' },
                { type: 'ENFP', label: 'NF 외교관', name: '유즈', line: '그 아이디어 완전 멋지다!' },
                { type: 'ESTJ', label: 'SJ 관리자', name: '도현', line: '우선순위 2개만 딱 잡자.' },
                { type: 'ISTP', label: 'SP 탐험가', name: '하람', line: '직접 해보면 답 나와.' },
              ].map((item) => (
                <div key={item.type} className="showcase-item">
                  <PersonaEmblem type={item.type} size={40} />
                  <div>
                    <div className="showcase-top">
                      <strong>{item.type}</strong>
                      <span>{item.name}</span>
                      <small>{item.label}</small>
                    </div>
                    <p className="showcase-quote">“{item.line}”</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="feature-pills">
              <span>4축 양극 스펙트럼</span>
              <span>PNG 결과 카드</span>
              <span>SSE 실시간 대화</span>
              <span>강점 미션 트래커</span>
            </div>
          </div>
        </div>
      )
  }

  const showInviteBanner =
    Boolean(state.invitedPartnerType) &&
    (state.phase === 'intro' || state.phase === 'diagnosis' || state.phase === 'home')
  const inviteSenderLabel = state.invitedFromName
    ? `${state.invitedFromName}(${state.invitedPartnerType})`
    : `${state.invitedPartnerType} 유형`

  return (
    <div className="app-frame">
      {showInviteBanner && (
        <div className="invite-banner" role="status">
          <PersonaEmblem type={state.invitedPartnerType} size={26} />
          <p className="invite-banner-text">
            <strong>{inviteSenderLabel}</strong> 친구가 궁합 비교를 보냈어요! 1~2분 진단 후 궁합 리포트를 확인하세요
          </p>
          {state.mbti && (
            <button
              type="button"
              className="invite-banner-btn"
              onClick={() => openCompatibility(state.invitedPartnerType)}
            >
              바로 비교 ({state.mbti}×{state.invitedPartnerType})
            </button>
          )}
          <button
            type="button"
            className="invite-banner-close"
            aria-label="초대 배너 닫기"
            onClick={() => update({ invitedPartnerType: null, invitedFromName: '' })}
          >
            ✕
          </button>
        </div>
      )}
      <button
        type="button"
        className="theme-toggle"
        onClick={toggleTheme}
        aria-label={state.theme === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환'}
        title={state.theme === 'dark' ? '라이트 모드' : '다크 모드'}
      >
        {state.theme === 'dark' ? '☀ 라이트' : '☾ 다크'}
      </button>
      {content}
      {isDebug && <DebugDrawer state={state} lastMeta={lastMeta} />}
    </div>
  )
}
