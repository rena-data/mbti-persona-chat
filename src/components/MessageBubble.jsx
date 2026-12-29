export default function MessageBubble({ role, text, streaming = false }) {
  return (
    <div className={`bubble-row ${role === 'user' ? 'user' : 'bot'}`}>
      <div className={`bubble ${streaming ? 'streaming' : ''}`}>
        <span className="bubble-text">{text}</span>
        {streaming && <span className="stream-cursor" aria-hidden="true" />}
      </div>
    </div>
  )
}
