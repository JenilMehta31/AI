import TokenInspector from './components/TokenInspector.jsx'

const FEATURES = [
  {
    label: 'Token Boundaries',
    accent: 'teal',
    desc: 'See exactly where your prompt splits into tokens, color-coded as you type.',
  },
  {
    label: 'Version Diffing',
    accent: 'blue',
    desc: 'Compare any two drafts of a prompt, and see the wording change and the cost change together.',
  },
  {
    label: 'Compression Suggestions',
    accent: 'orange',
    desc: 'Catches filler phrases and reworded repeat instructions, with token savings estimated per fix.',
  },
  {
    label: 'PDF Reports',
    accent: 'gold',
    desc: "Export a clean report of a prompt's version history, cost breakdown, and efficiency notes.",
  },
]

export default function App() {
  return (
    <div className="landing">
      <div className="landing-glow" aria-hidden="true" />

      <nav className="nav">
        <a className="nav-wordmark" href="/">
          <span className="nav-mark">{'{ }'}</span>
          PromptLab
        </a>
        <div className="nav-actions">
          <a className="btn btn-ghost" href="/login">Log in</a>
          <a className="btn btn-primary" href="/signup">Sign up free</a>
        </div>
      </nav>

      <header className="hero">
        <div className="hero-copy">
          <span className="eyebrow">Prompt engineering toolkit</span>
          <h1>
            See exactly what<br />your prompts cost.
          </h1>
          <p className="hero-sub">
            Write prompts, watch them tokenize in real time, and catch the filler words
            and repeated instructions quietly inflating your bill, before you ship them.
          </p>
          <div className="hero-actions">
            <a className="btn btn-primary btn-lg" href="/signup">
              Get started &rarr;
            </a>
            <a className="btn btn-ghost btn-lg" href="/login">
              I already have an account
            </a>
          </div>
        </div>

        <div className="hero-visual">
          <TokenInspector />
        </div>
      </header>

      <section className="features">
        <div className="features-heading">
          <h2>What it does</h2>
          <p>Four tools, one workflow: write, inspect, compare, export.</p>
        </div>
        <div className="features-grid">
          {FEATURES.map((f) => (
            <div className="feature-card" key={f.label}>
              <span className={`feature-dot dot-${f.accent}`} />
              <h3>{f.label}</h3>
              <p>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="cta-band">
        <h2>Stop guessing what your prompts cost.</h2>
        <a className="btn btn-primary btn-lg" href="/signup">
          Create a free account
        </a>
      </section>

      <footer className="footer">
        <span>PromptLab &mdash; built by Jenil Mehta</span>
        <a href="https://github.com/JenilMehta31/AI" target="_blank" rel="noreferrer">
          View on GitHub
        </a>
      </footer>
    </div>
  )
}
