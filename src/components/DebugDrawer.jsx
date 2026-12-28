import { useState } from 'react'
import { clearEvents, getEvents, getFunnelSummary } from '../lib/analytics.js'

export default function DebugDrawer({ state, lastMeta }) {
  const [open, setOpen] = useState(false)
  const [, setTick] = useState(0)

  const events = getEvents()
  const funnel = getFunnelSummary(events)

  return (
    <div className="debug-root">
      <button
        type="button"
        className="debug-toggle"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        {open ? '✕ Debug' : '⚙ Debug'}
      </button>

      {open && (
        <aside className="debug-drawer" aria-label="Observability Debug Inspector">
          <div className="debug-head">
            <strong>Observability Inspector</strong>
            <button
              type="button"
              className="debug-clear"
              onClick={() => {
                clearEvents()
                setTick((t) => t + 1)
              }}
            >
              로그 비우기
            </button>
          </div>

          <section className="debug-sec">
            <h4>Funnel</h4>
            <div className="debug-funnel">
              {funnel.map((f) => (
                <span key={f.step} className={`debug-pill ${f.reached ? 'reached' : ''}`}>
                  {f.step}: {f.count}
                </span>
              ))}
            </div>
          </section>

          <section className="debug-sec">
            <h4>State</h4>
            <pre className="debug-pre">
              {JSON.stringify(
                {
                  phase: state.phase,
                  mbti: state.mbti,
                  persona: state.persona?.type || null,
                  turns: state.intimacyTurns,
                  scores: state.scores,
                  uncertainAxes: state.uncertainAxes,
                  missionsCount: state.missions?.length || 0,
                },
                null,
                2
              )}
            </pre>
          </section>

          {lastMeta && (
            <section className="debug-sec">
              <h4>Last API Meta</h4>
              <pre className="debug-pre">{JSON.stringify(lastMeta, null, 2)}</pre>
            </section>
          )}

          <section className="debug-sec">
            <h4>Recent Events ({events.length})</h4>
            <ul className="debug-events">
              {events
                .slice(-8)
                .reverse()
                .map((ev, i) => (
                  <li key={i}>
                    <b>{ev.name}</b> <small>{ev.ts.slice(11, 19)}</small>
                  </li>
                ))}
            </ul>
          </section>
        </aside>
      )}
    </div>
  )
}
