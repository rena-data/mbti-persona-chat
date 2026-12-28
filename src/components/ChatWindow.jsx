import { useEffect, useRef, useState } from 'react'
import MessageBubble from './MessageBubble.jsx'
import TypingIndicator from './TypingIndicator.jsx'

// 진단·페르소나 대화 공용 채팅 UI — aria-live, 스크롤 하단 이동 버튼, 메시지 복사 지원
export default function ChatWindow({
  messages,
  typing,
  onSend,
  disabled,
  placeholder,
  aboveInput,
  footer,
  copyableBot = false,
}) {
  const [input, setInput] = useState('')
  const [showScrollBtn, setShowScrollBtn] = useState(false)
  const scrollRef = useRef(null)
  const endRef = useRef(null)

  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
    if (distFromBottom < 140) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages, typing])

  function handleScroll() {
    const el = scrollRef.current
    if (!el) return
    const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
    setShowScrollBtn(distFromBottom > 160)
  }

  function scrollToBottom() {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
    setShowScrollBtn(false)
  }

  function submit(e) {
    e.preventDefault()
    const text = input.trim()
    if (!text || disabled) return
    setInput('')
    onSend(text)
  }

  return (
    <div className="chat">
      <div className="chat-scroll-wrap">
        <div
          ref={scrollRef}
          className="chat-scroll"
          role="log"
          aria-live="polite"
          aria-relevant="additions text"
          onScroll={handleScroll}
        >
          {messages.map((m, i) => (
            <MessageBubble
              key={i}
              role={m.role}
              text={m.text}
              streaming={Boolean(m.streaming)}
              copyable={copyableBot}
            />
          ))}
          {typing && <TypingIndicator />}
          <div ref={endRef} />
        </div>

        {showScrollBtn && (
          <button
            type="button"
            className="scroll-bottom-btn"
            onClick={scrollToBottom}
            aria-label="맨 아래로 이동"
          >
            ↓ 최신 메시지
          </button>
        )}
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
