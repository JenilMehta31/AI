import { useEffect, useMemo, useRef, useState } from 'react'

const SAMPLES = [
  {
    text: "Please make sure to always respond in JSON format, following the schema exactly.",
    flag: { phrase: '"Please make sure to"', saved: 4 },
  },
  {
    text: "You are a senior backend engineer reviewing a pull request for security issues.",
    flag: null,
  },
  {
    text: "Summarize this contract in plain English and flag any risky clauses for review.",
    flag: null,
  },
]

const TOKEN_COLORS = ['t0', 't1', 't2', 't3', 't4', 't5']
const RATE_PER_MILLION = 2.5 // GPT-4o, matches the app's own default

// Lightweight heuristic splitter — mimics subword tokenization visually
// (long words get split into two chunks) without needing the real tokenizer
// bundled into a marketing page.
function fakeTokenize(text) {
  const words = text.match(/\s*\S+/g) || []
  const chunks = []
  words.forEach((w) => {
    const trimmed = w.trimStart()
    const lead = w.slice(0, w.length - trimmed.length)
    if (trimmed.length > 7) {
      const cut = Math.ceil(trimmed.length * 0.55)
      chunks.push(lead + trimmed.slice(0, cut))
      chunks.push(trimmed.slice(cut))
    } else {
      chunks.push(w)
    }
  })
  return chunks
}

export default function TokenInspector() {
  const [sampleIndex, setSampleIndex] = useState(0)
  const [typedLength, setTypedLength] = useState(0)
  const [phase, setPhase] = useState('typing') // typing | revealed | leaving
  const timeoutRef = useRef(null)

  const sample = SAMPLES[sampleIndex]

  useEffect(() => {
    clearTimeout(timeoutRef.current)

    if (phase === 'typing') {
      if (typedLength < sample.text.length) {
        timeoutRef.current = setTimeout(() => setTypedLength((n) => n + 1), 22)
      } else {
        timeoutRef.current = setTimeout(() => setPhase('revealed'), 350)
      }
    } else if (phase === 'revealed') {
      timeoutRef.current = setTimeout(() => setPhase('leaving'), 2600)
    } else if (phase === 'leaving') {
      timeoutRef.current = setTimeout(() => {
        setSampleIndex((i) => (i + 1) % SAMPLES.length)
        setTypedLength(0)
        setPhase('typing')
      }, 400)
    }

    return () => clearTimeout(timeoutRef.current)
  }, [phase, typedLength, sample.text.length])

  const typedText = sample.text.slice(0, typedLength)
  const chunks = useMemo(
    () => (phase !== 'typing' ? fakeTokenize(sample.text) : []),
    [phase, sample.text]
  )
  const tokenCount = chunks.length
  const cost = ((tokenCount / 1_000_000) * RATE_PER_MILLION).toFixed(6)

  return (
    <div className={`inspector-card ${phase === 'leaving' ? 'is-leaving' : ''}`}>
      <div className="inspector-topbar">
        <span className="inspector-dot" />
        <span className="inspector-dot" />
        <span className="inspector-dot" />
        <span className="inspector-title">token-inspector.live</span>
      </div>

      <div className="inspector-body">
        {phase === 'typing' ? (
          <p className="inspector-typing">
            {typedText}
            <span className="inspector-caret" />
          </p>
        ) : (
          <p className="inspector-chunks">
            {chunks.map((chunk, i) => (
              <span
                key={i}
                className={`chunk ${TOKEN_COLORS[i % TOKEN_COLORS.length]}`}
                style={{ animationDelay: `${i * 18}ms` }}
              >
                {chunk}
              </span>
            ))}
          </p>
        )}

        <div className={`inspector-stats ${phase !== 'typing' ? 'is-visible' : ''}`}>
          <div className="inspector-stat">
            <span className="inspector-stat-value">{tokenCount}</span>
            <span className="inspector-stat-label">tokens</span>
          </div>
          <div className="inspector-stat">
            <span className="inspector-stat-value">${cost}</span>
            <span className="inspector-stat-label">est. cost</span>
          </div>
          {sample.flag && (
            <div className="inspector-flag">
              <span className="inspector-flag-dot" />
              {sample.flag.phrase} — save ~{sample.flag.saved} tokens
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
