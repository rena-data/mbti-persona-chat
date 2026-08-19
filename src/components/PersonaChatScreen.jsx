import { useState } from 'react'
import ChatWindow from './ChatWindow.jsx'
import AspectChips from './AspectChips.jsx'
import { personaChat } from '../lib/api.js'
import { PERSONAS, buildPersonaSystem } from '../lib/personas.js'
import { intimacyLevel, levelName } from '../lib/storage.js'

export default function PersonaChatScreen({ state, update, onHome }) {
  const [typing, setTyping] = useState(false)
  const p = PERSONAS[state.persona.type]
  const lv = intimacyLevel(state.intimacyTurns)

  async function send(text) {
    const messages = [...state.personaMessages, { role: 'user', text }]
    const turns = state.intimacyTurns + 1
    update({ personaMessages: messages, intimacyTurns: turns })
    setTyping(true)
    try {
      const system = buildPersonaSystem(state.persona.type, state.mbti, intimacyLevel(turns))
      const r = await personaChat(system, messages)
      const leveledUp = intimacyLevel(turns) > intimacyLevel(turns - 1)
      const extra = leveledUp
        ? [{ role: 'model', text: `🎉 친밀도 레벨업! 이제 우리 Lv.${intimacyLevel(turns)} '${levelName(intimacyLevel(turns))}' 사이야!` }]
        : []
      update({
        personaMessages: [...messages, { role: 'model', text: r.text }, ...extra],
        intimacyTurns: turns,
      })
    } catch {
      update({
        personaMessages: [...messages, { role: 'model', text: '앗, 연결이 잠깐 삐끗했어 😅 다시 한 번 말해줄래?' }],
        intimacyTurns: turns,
      })
    } finally {
      setTyping(false)
    }
  }

  function pickAspect(aspect) {
    update({ aspectHistory: [...(state.aspectHistory || []), aspect].slice(-5) })
    send(`「${aspect}」 관점에서 내 유형(${state.mbti})은 어떤 편이야? 강점으로 키울 수 있는 팁도 알려줘!`)
  }

  return (
    <div className="screen">
      <header className="topbar">
        <button className="back" onClick={onHome} aria-label="홈으로">
          ‹
        </button>
        <span className="topbar-title">
          {p.emoji} {p.name}
          <small> · {state.persona.type}</small>
        </span>
        <span className="level-badge">
          Lv.{lv} {levelName(lv)}
        </span>
      </header>
      <ChatWindow
        messages={state.personaMessages.map((m) => ({ role: m.role === 'user' ? 'user' : 'bot', text: m.text }))}
        typing={typing}
        onSend={send}
        disabled={typing}
        placeholder={`${p.name}에게 말 걸기...`}
        aboveInput={<AspectChips onPick={pickAspect} disabled={typing} />}
      />
    </div>
  )
}
