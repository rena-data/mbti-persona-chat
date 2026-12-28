import { useMemo, useRef, useState } from 'react'
import ChatWindow from './ChatWindow.jsx'
import AspectChips from './AspectChips.jsx'
import PersonaEmblem from './PersonaEmblem.jsx'
import { personaChat } from '../lib/api.js'
import { PERSONAS, getTemperament, summarizeDiagnosis } from '../lib/personas.js'
import { getPersonaMessages, intimacyLevel, levelName, turnsToNextLevel } from '../lib/storage.js'
import { extractMissionTips, mergeMissions } from '../lib/missions.js'
import { trackEvent } from '../lib/analytics.js'

export default function PersonaChatScreen({ state, update, onHome, onSwitchPersona, onMeta }) {
  const [typing, setTyping] = useState(false)
  const [streamingText, setStreamingText] = useState('')
  const [errorInfo, setErrorInfo] = useState(null) // { message, retryText, retryAspect }
  const [toast, setToast] = useState('')
  const abortRef = useRef(null)

  const personaType = state.persona.type
  const p = PERSONAS[personaType]
  const temp = getTemperament(personaType)
  const lv = intimacyLevel(state.intimacyTurns)
  const remainingToNext = turnsToNextLevel(state.intimacyTurns)
  const currentMessages = getPersonaMessages(state, personaType)
  const diagnosisSummary = useMemo(() => summarizeDiagnosis(state.answers), [state.answers])

  const savedFriends = useMemo(() => {
    const types = Object.keys(state.personaMessagesByType || {}).filter(
      (t) => PERSONAS[t] && (state.personaMessagesByType[t]?.length || 0) > 0
    )
    if (!types.includes(personaType)) types.unshift(personaType)
    return types
  }, [state.personaMessagesByType, personaType])

  function showToast(msg) {
    setToast(msg)
    setTimeout(() => setToast((cur) => (cur === msg ? '' : cur)), 2600)
  }

  async function send(text, aspect = null, isRetry = false) {
    if (typing) return
    setErrorInfo(null)

    const baseMessages = getPersonaMessages(state, personaType)
    const userMessages = isRetry
      ? baseMessages
      : [...baseMessages, { role: 'user', text }]

    const nextByTypePending = {
      ...(state.personaMessagesByType || {}),
      [personaType]: userMessages,
    }
    const aspectPatch = aspect
      ? { aspectHistory: [...(state.aspectHistory || []), aspect].slice(-5) }
      : {}

    // 실패 시 intimacyTurns가 오르지 않도록 여기서는 증가시키지 않음!
    update({
      personaMessages: userMessages,
      personaMessagesByType: nextByTypePending,
      ...aspectPatch,
    })

    setTyping(true)
    setStreamingText('')

    const controller = new AbortController()
    abortRef.current = controller

    try {
      const nextTurns = state.intimacyTurns + 1
      const nextLv = intimacyLevel(nextTurns)

      const res = await personaChat({
        personaType,
        userType: state.mbti,
        intimacyLevel: nextLv,
        diagnosisSummary,
        aspect,
        messages: userMessages,
        stream: true,
        signal: controller.signal,
        onChunk: (accumulated) => {
          setStreamingText(accumulated)
        },
      })

      if (res.meta) onMeta?.(res.meta)

      const prevLv = intimacyLevel(state.intimacyTurns)
      const leveledUp = nextLv > prevLv
      if (state.intimacyTurns === 0) trackEvent('first_turn', { personaType })
      if (leveledUp && nextLv === 2) trackEvent('lv2', { personaType })

      const extra = leveledUp
        ? [{ role: 'model', text: `🎉 친밀도 레벨업! 이제 우리 Lv.${nextLv} '${levelName(nextLv)}' 사이야!` }]
        : []

      const finalMessages = [...userMessages, { role: 'model', text: res.text }, ...extra]

      // 관점 칩 응답이면 실천 팁을 추출해 강점 미션 트래커에 자동 반영
      let missionsPatch = {}
      if (aspect) {
        const extracted = extractMissionTips(res.text, aspect, personaType)
        if (extracted.length > 0) {
          const { missions, addedCount } = mergeMissions(state.missions || [], extracted)
          if (addedCount > 0) {
            missionsPatch = { missions }
            trackEvent('mission_add', { aspect, count: addedCount })
            showToast(`강점 미션 ${addedCount}개가 홈 트래커에 저장됐어요`)
          }
        }
      }

      update({
        personaMessages: finalMessages,
        personaMessagesByType: {
          ...(state.personaMessagesByType || {}),
          [personaType]: finalMessages,
        },
        intimacyTurns: nextTurns,
        ...missionsPatch,
      })
    } catch (e) {
      trackEvent('chat_error', { personaType, reason: e?.message || 'unknown' })
      setErrorInfo({
        message: e?.message || '연결이 잠깐 불안정했어요. 다시 시도해 주세요.',
        retryText: text,
        retryAspect: aspect,
      })
    } finally {
      abortRef.current = null
      setStreamingText('')
      setTyping(false)
    }
  }

  function handleRetry() {
    if (!errorInfo) return
    trackEvent('chat_retry', { personaType })
    const { retryText, retryAspect } = errorInfo
    send(retryText, retryAspect, true)
  }

  function pickAspect(aspect) {
    send(`「${aspect}」 관점에서 내 유형(${state.mbti})은 어떤 편이야? 강점으로 키울 수 있는 실천 팁도 알려줘!`, aspect)
  }

  const displayMessages = [
    ...currentMessages.map((m) => ({ role: m.role === 'user' ? 'user' : 'bot', text: m.text })),
    ...(streamingText ? [{ role: 'bot', text: streamingText, streaming: true }] : []),
  ]

  const progressInLevel = lv >= 5 ? 100 : Math.round(((state.intimacyTurns % 6) / 6) * 100)
  const doneMissions = (state.missions || []).filter((m) => m.done).length
  const totalMissions = (state.missions || []).length

  return (
    <div className="chat-desktop-shell">
      <aside className="chat-sidebar" aria-label="페르소나 정보">
        <div className="sidebar-persona">
          <PersonaEmblem type={personaType} size={56} />
          <div>
            <span className="temperament-pill small">
              {temp.code} · {temp.label}
            </span>
            <h2 className="sidebar-name">
              {p.name} <small>{personaType}</small>
            </h2>
          </div>
        </div>

        <p className="sidebar-vibe">{p.vibe}</p>

        <div className="sidebar-card">
          <div className="sidebar-card-head">
            <span>친밀도 Lv.{lv}</span>
            <strong>{levelName(lv)}</strong>
          </div>
          <div className="mini-progress">
            <div className="mini-progress-fill" style={{ width: `${progressInLevel}%` }} />
          </div>
          <p className="hint">
            {lv >= 5 ? '최고 친밀도에 도달했어요!' : `다음 레벨까지 ${remainingToNext}턴 남음`}
          </p>
        </div>

        {savedFriends.length > 1 && (
          <div className="sidebar-card">
            <div className="sidebar-card-head">
              <span>대화 중인 친구</span>
              <small>{savedFriends.length}명</small>
            </div>
            <div className="friend-switch-list">
              {savedFriends.map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`friend-switch-btn ${t === personaType ? 'active' : ''}`}
                  onClick={() => t !== personaType && onSwitchPersona(t)}
                >
                  <PersonaEmblem type={t} size={24} />
                  <span>
                    {PERSONAS[t].name} · {t}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="sidebar-card">
          <div className="sidebar-card-head">
            <span>내 강점 미션</span>
            <strong>
              {doneMissions}/{totalMissions}
            </strong>
          </div>
          <p className="hint">관점 칩을 눌러 코칭을 받으면 실천 팁이 자동 저장돼요.</p>
          <button type="button" className="secondary small-btn" onClick={onHome}>
            홈에서 미션 관리하기
          </button>
        </div>
      </aside>

      <div className="screen chat-main-col">
        <header className="topbar">
          <button className="back" onClick={onHome} aria-label="홈으로">
            ‹
          </button>
          <PersonaEmblem type={personaType} size={32} />
          <span className="topbar-title">
            {p.name}
            <small> · {personaType}</small>
          </span>
          <span className="level-badge">
            Lv.{lv} {levelName(lv)}
          </span>
        </header>

        {toast && (
          <div className="chat-toast" role="status" aria-live="polite">
            ✓ {toast}
          </div>
        )}

        <ChatWindow
          messages={displayMessages}
          typing={typing && !streamingText}
          onSend={(text) => send(text, null)}
          disabled={typing}
          placeholder={`${p.name}에게 말 걸기...`}
          copyableBot
          aboveInput={
            <>
              {errorInfo && (
                <div className="error-banner" role="alert">
                  <span>{errorInfo.message}</span>
                  <button type="button" className="retry-btn" onClick={handleRetry}>
                    다시 시도
                  </button>
                </div>
              )}
              <AspectChips onPick={pickAspect} disabled={typing} />
            </>
          }
        />
      </div>
    </div>
  )
}
