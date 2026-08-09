export default function MessageBubble({ role, text }) {
  return (
    <div className={`bubble-row ${role === 'user' ? 'user' : 'bot'}`}>
      <div className="bubble">{text}</div>
    </div>
  )
}
