// 진단 진행률 — 끝이 보이게 (기획서 §6: 지루한 테스트 이탈 방지)
export default function ProgressBar({ done, total }) {
  const pct = total ? Math.round((done / total) * 100) : 0
  return (
    <div className="progress-wrap" aria-label={`진행률 ${done}/${total}`}>
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${pct}%` }} />
      </div>
      <span className="progress-label">
        {done}/{total}
      </span>
    </div>
  )
}
