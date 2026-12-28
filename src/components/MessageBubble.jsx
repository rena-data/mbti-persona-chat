import { useState } from 'react'

export default function MessageBubble({ role, text, streaming = false, copyable = false }) {
  const [copied, setCopied] = useState(false)

  function copyText() {
    if (!text || !navigator.clipboard) return
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1400)
    }).catch(() => {})
  }

  return (
    <div className={`bubble-row ${role === 'user' ? 'user' : 'bot'}`}>
      <div className={`bubble ${streaming ? 'streaming' : ''}`}>
        <span className="bubble-text">{text}</span>
        {streaming && <span className="stream-cursor" aria-hidden="true" />}
        {copyable && role !== 'user' && !streaming && text && (
          <button
            type="button"
            className="bubble-copy"
            onClick={copyText}
            aria-label="메시지 복사"
            title="메시지 복사"
          >
            {copied ? '복사됨 ✓' : '복사'}
          </button>
        )}
      </div>
    </div>
  )
}
