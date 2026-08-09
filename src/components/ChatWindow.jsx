import { useEffect, useRef, useState } from 'react'
import MessageBubble from './MessageBubble.jsx'
import TypingIndicator from './TypingIndicator.jsx'

// 진단·페르소나 대화 공용 채팅 UI — 설계서 §2
// footer를 주면 텍스트 입력창 대신 렌더 (진단의 2지선다 선택지 등)
export default function ChatWindow({ messages, typing, onSend, disabled, placeholder, aboveInput, footer }) {
  const [input, setInput] = useState('')
  const endRef = useRef(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, typing])

  function submit(e) {
    e.preventDefault()
    const text = input.trim()
    if (!text || disabled) return
    setInput('')
    onSend(text)
  }

  return (
    <div className="chat">
      <div className="chat-scroll">
        {messages.map((m, i) => (
          <MessageBubble key={i} role={m.role} text={m.text} />
        ))}
        {typing && <TypingIndicator />}
        <div ref={endRef} />
      </div>
      {aboveInput}
      {footer || (
      <form className="chat-input" onSubmit={submit}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={placeholder || '편하게 얘기해줘...'}
          disabled={disabled}
          maxLength={500}
          aria-label="메시지 입력"
        />
        <button type="submit" disabled={disabled || !input.trim()}>
          보내기
        </button>
      </form>
      )}
    </div>
  )
}
