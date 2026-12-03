import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Activity,
  ArrowUpRight,
  BadgeCheck,
  Check,
  Code2,
  Copy,
  GitBranch,
  GitFork,
  Github,
  Layers,
  Linkedin,
  Mail,
  Send,
  Star,
} from 'lucide-react'
import {
  KOPY_NOTES,
  PROFILE,
  SOCIAL_LINKS,
  STACK_CELLS,
  type ProjectItem,
  type SocialLinkItem,
} from './data/portfolio'
import { INITIAL_CONTRIBUTIONS, type ContributionDay } from './data/contributions'
import { ProjectSheet } from './components/ProjectSheet'
import { CommandMenu } from './components/CommandMenu'
import { CreationCursor } from './components/CreationCursor'
import { NameSideAnimation } from './components/NameSideAnimation'

type SectionId = 'work' | 'activity' | 'connect'

interface MonthMarker {
  col: number
  label: string
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function getMonthMarkers(days: ContributionDay[]): MonthMarker[] {
  const markers: MonthMarker[] = []
  let lastMonth = -1
  for (let col = 0; col < Math.floor(days.length / 7); col += 1) {
    const day = days[col * 7]
    if (!day) continue
    const monthIdx = Number(day.d.slice(5, 7)) - 1
    if (monthIdx !== lastMonth && col <= 21) {
      if (markers.length === 0 || col - markers[markers.length - 1].col >= 3) {
        markers.push({ col: col + 1, label: MONTH_NAMES[monthIdx] ?? '' })
      }
      lastMonth = monthIdx
    }
  }
  return markers
}

function getIstTimeWithSeconds(): string {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(new Date())
}

function renderSocialIcon(id: SocialLinkItem['id']) {
  const props = { size: 13, strokeWidth: 1.7, 'aria-hidden': true as const }
  switch (id) {
    case 'github':
      return <Github {...props} />
    case 'linkedin':
      return <Linkedin {...props} />
    case 'x':
      return (
        <svg
          width={13}
          height={13}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.7}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M4 4l11.7 16h4.3L8.3 4H4z" />
          <path d="M4 20l6.8-6.8m2.4-2.4L20 4" />
        </svg>
      )
  }
}

function CrossCorners({ top = false, bottom = true }: { top?: boolean; bottom?: boolean }) {
  return (
    <>
      {top && (
        <>
          <span className="cross-node cross-tl" aria-hidden="true" />
          <span className="cross-node cross-tr" aria-hidden="true" />
        </>
      )}
      {bottom && (
        <>
          <span className="cross-node cross-bl" aria-hidden="true" />
          <span className="cross-node cross-br" aria-hidden="true" />
        </>
      )}
    </>
  )
}

export function App() {
  const columnRef = useRef<HTMLDivElement | null>(null)
  const heroRef = useRef<HTMLElement | null>(null)
  const cardRef = useRef<HTMLElement | null>(null)
  const activityRef = useRef<HTMLDivElement | null>(null)
  const stackRef = useRef<HTMLDivElement | null>(null)

  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null)
  const [cmdOpen, setCmdOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [avatarFailed, setAvatarFailed] = useState(false)
  const [activeSection, setActiveSection] = useState<SectionId>('work')
  const [animRunKey, setAnimRunKey] = useState(0)
  const [hoveredDay, setHoveredDay] = useState<ContributionDay | null>(null)
  const [istTime, setIstTime] = useState<string>(() => getIstTimeWithSeconds())
  const [kopyStats, setKopyStats] = useState({
    stars: KOPY_NOTES.stars,
    forks: KOPY_NOTES.forks,
  })
  const [repoCount, setRepoCount] = useState<number>(PROFILE.repoCount)
  const [contribData, setContribData] = useState<{ total: number; days: ContributionDay[] }>(
    INITIAL_CONTRIBUTIONS,
  )

  useEffect(() => {
    const timer = window.setInterval(() => setIstTime(getIstTimeWithSeconds()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  // Live GitHub & contribution sync with verified static initial state (zero CLS)
  useEffect(() => {
    const controller = new AbortController()
    Promise.allSettled([
      fetch('https://api.github.com/repos/ADIxxDEV/kopy-notes', { signal: controller.signal }).then((r) =>
        r.ok ? r.json() : null,
      ),
      fetch('https://api.github.com/users/ADIxxDEV', { signal: controller.signal }).then((r) =>
        r.ok ? r.json() : null,
      ),
      fetch('https://github-contributions-api.jogruber.de/v4/ADIxxDEV?y=last', {
        signal: controller.signal,
      }).then((r) => (r.ok ? r.json() : null)),
    ]).then(([repoRes, userRes, contribRes]) => {
      if (repoRes.status === 'fulfilled' && repoRes.value) {
        const { stargazers_count, forks_count } = repoRes.value
        if (typeof stargazers_count === 'number' && typeof forks_count === 'number') {
          setKopyStats({ stars: stargazers_count, forks: forks_count })
        }
      }
      if (userRes.status === 'fulfilled' && userRes.value) {
        if (typeof userRes.value.public_repos === 'number') {
          setRepoCount(userRes.value.public_repos)
        }
      }
      if (
        contribRes.status === 'fulfilled' &&
        contribRes.value &&
        Array.isArray(contribRes.value.contributions)
      ) {
        const recent = contribRes.value.contributions.slice(-168).map(
          (item: { date: string; count: number; level: 0 | 1 | 2 | 3 | 4 }) => ({
            d: item.date,
            c: item.count,
            l: item.level,
          }),
        )
        const total = contribRes.value.total?.lastYear
        if (recent.length > 0 && typeof total === 'number') {
          setContribData({ total, days: recent })
        }
      }
    })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const ids: SectionId[] = ['work', 'activity', 'connect']
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null)

    if (elements.length === 0) return

    const syncSection = (entries?: IntersectionObserverEntry[]) => {
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 16
      if (atBottom) {
        setActiveSection('connect')
        return
      }
      if (window.scrollY < 48) {
        setActiveSection('work')
        return
      }
      if (entries) {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)
        if (visible[0]?.target?.id) {
          setActiveSection(visible[0].target.id as SectionId)
        }
      }
    }

    const observer = new IntersectionObserver((entries) => syncSection(entries), {
      rootMargin: '-20% 0px -45% 0px',
      threshold: [0.1, 0.4, 0.7],
    })

    elements.forEach((el) => observer.observe(el))
    const onScroll = () => syncSection()
    window.addEventListener('scroll', onScroll, { passive: true })

    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  const copyEmail = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email)
    } catch {
      const helper = document.createElement('textarea')
      helper.value = PROFILE.email
      helper.setAttribute('readonly', '')
      helper.style.position = 'fixed'
      helper.style.opacity = '0'
      document.body.appendChild(helper)
      helper.select()
      document.execCommand('copy')
      document.body.removeChild(helper)
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 2000)
  }, [])

  // Keyboard shortcuts: Cmd/Ctrl+K for command menu, C to copy email
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCmdOpen((prev) => !prev)
        return
      }
      if (e.metaKey || e.ctrlKey || e.altKey || cmdOpen) return
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement | null)?.isContentEditable) {
        return
      }
      if (e.key.toLowerCase() === 'c') {
        void copyEmail()
      } else if (e.key.toLowerCase() === 'r') {
        setAnimRunKey((k) => k + 1)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [copyEmail, cmdOpen])

  const projectWithLiveStats: ProjectItem = {
    ...KOPY_NOTES,
    stars: kopyStats.stars,
    forks: kopyStats.forks,
  }

  const monthMarkers = getMonthMarkers(contribData.days)

  return (
    <>
      <div className="blueprint-backdrop" aria-hidden="true" />

      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <div className="viewport-wrap">
        <div ref={columnRef} className="grid-column folio-enter">
          <CreationCursor
            columnRef={columnRef}
            heroRef={heroRef}
            cardRef={cardRef}
            activityRef={activityRef}
            stackRef={stackRef}
            runKey={animRunKey}
          />
          <header className="topbar grid-band">
            <CrossCorners top bottom />
            <div className="brand-group">
              <button
                type="button"
                className="brand-mark"
                aria-label="Replay creation animation"
                onClick={() => setAnimRunKey((k) => k + 1)}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M12 4L19.5 20H16.4L14.7 16.2H9.3L7.6 20H4.5L12 4ZM12 9.2L10.3 13.7H13.7L12 9.2Z"
                    fill="#F4F4F5"
                  />
                </svg>
              </button>
              <div className="brand-wordmark">
                <span className="brand-name">{PROFILE.brandName}</span>
                <span className="brand-handle">{PROFILE.handle}</span>
              </div>
            </div>

            <div className="topbar-right">
              <button
                type="button"
                className="cmd-trigger"
                aria-label="Open quick command menu"
                onClick={() => setCmdOpen(true)}
              >
                <span>⌘K</span>
              </button>
              <a href="#connect" className="status-pill">
                <span className="status-dot" aria-hidden="true" />
                <span>{PROFILE.statusLabel}</span>
              </a>
            </div>
          </header>

          <main id="main-content" tabIndex={-1}>
            <section ref={heroRef} className="hero grid-band">
              <CrossCorners />
              <div className="identity-row">
                <div className="identity-left">
                  <div className="avatar-frame">
                    {!avatarFailed ? (
                      <img
                        src={PROFILE.avatarUrl}
                        alt={`${PROFILE.fullName} profile portrait`}
                        className="avatar-img"
                        width={40}
                        height={40}
                        decoding="async"
                        onError={() => setAvatarFailed(true)}
                      />
                    ) : (
                      <svg
                        width={40}
                        height={40}
                        viewBox="0 0 40 40"
                        fill="none"
                        role="img"
                        aria-label={PROFILE.fullName}
                      >
                        <rect width="40" height="40" fill="#16171D" />
                        <text
                          x="20"
                          y="25"
                          textAnchor="middle"
                          fill="#F4F4F5"
                          fontFamily="Instrument Sans, sans-serif"
                          fontSize="16"
                          fontWeight="600"
                        >
                          A
                        </text>
                      </svg>
                    )}
                  </div>
                  <div className="identity-meta">
                    <div className="identity-name-row">
                      <span className="identity-name">{PROFILE.fullName}</span>
                      <BadgeCheck size={14} strokeWidth={2} className="verified-icon" aria-hidden="true" />
                    </div>
                    <span className="identity-sub">
                      Founder, {PROFILE.studio} · {PROFILE.location}
                    </span>
                  </div>
                </div>

                <NameSideAnimation />
              </div>

              <h1 className="hero-title">{PROFILE.headline}</h1>
              <p className="hero-bio">
                Full-stack developer crafting offline-first software and minimal web systems with
                TypeScript, React, and Python. Currently building{' '}
                <a
                  href={KOPY_NOTES.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-pill"
                >
                  Kopy Notes
                </a>{' '}
                at {PROFILE.studio}.
              </p>

              <div className="hero-actions">
                <button type="button" className="btn btn-primary" onClick={copyEmail}>
                  {copied ? (
                    <Check
                      size={14}
                      strokeWidth={1.8}
                      style={{ color: '#059669' }}
                      aria-hidden="true"
                    />
                  ) : (
                    <Copy size={14} strokeWidth={1.6} aria-hidden="true" />
                  )}
                  <span>{copied ? 'Copied email' : 'Copy email'}</span>
                  <kbd className="kbd-hint" aria-hidden="true">
                    C
                  </kbd>
                </button>
                <a
                  href={PROFILE.githubProfileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-dashed"
                >
                  <Github size={14} strokeWidth={1.6} aria-hidden="true" />
                  <span>GitHub</span>
                  <ArrowUpRight size={13} strokeWidth={1.6} aria-hidden="true" />
                </a>
                <a href={`mailto:${PROFILE.email}`} className="btn btn-dashed btn-mono">
                  <Send size={13} strokeWidth={1.6} aria-hidden="true" />
                  <span>{PROFILE.email}</span>
                </a>
              </div>
            </section>

            <div className="hatch-band" aria-hidden="true">
              <CrossCorners />
            </div>

            {/* About Me */}
            <section id="about-me">
              <div className="section-header-band grid-band">
                <CrossCorners />
                <h2 className="section-title-mixed">
                  About <strong>Me.</strong>
                </h2>
                <span className="section-meta">{PROFILE.experienceLabel} · Self-taught</span>
              </div>

              <div className="about-block grid-band">
                <CrossCorners />
                <p className="about-copy">
                  A student from a small city, <strong>self-taught dev</strong>. Maybe nothing left in tech
                  to explore — from <strong>AI fine-tuning</strong> to <strong>app development</strong> to{' '}
                  <strong>kernel-level changes</strong>, all done with more than{' '}
                  <strong>3 years of experience</strong>.
                </p>
                <div className="about-callout">
                  <span className="about-callout-left">
                    <GitBranch size={13} strokeWidth={1.7} className="about-callout-icon" aria-hidden="true" />
                    <span>{PROFILE.aboutHighlight}</span>
                  </span>
                </div>
              </div>
            </section>

            <div className="hatch-band" aria-hidden="true">
              <CrossCorners />
            </div>

            <div className="hatch-band" aria-hidden="true">
              <CrossCorners />
            </div>

            {/* Selected Work — Kopy Notes only (Name, Stars, Forks, Stack, Links) */}
            <section id="work">
              <div className="section-header-band grid-band">
                <CrossCorners />
                <h2 className="section-title-mixed">
                  Selected <strong>Work.</strong>
                </h2>
                <span className="section-meta">{KOPY_NOTES.year}</span>
              </div>

              <div className="project-block grid-band">
                <CrossCorners />
                <article ref={cardRef} className="project-card-frame">
                  <span className="card-corner-tick card-corner-tl" aria-hidden="true" />
                  <span className="card-corner-tick card-corner-tr" aria-hidden="true" />
                  <span className="card-corner-tick card-corner-bl" aria-hidden="true" />
                  <span className="card-corner-tick card-corner-br" aria-hidden="true" />
                  <div className="project-card-body">
                    <div className="project-header-row">
                      <div className="project-title-group">
                        <h3 className="project-name">{KOPY_NOTES.title}</h3>
                        <span className="project-status-badge">
                          <span className="status-dot" aria-hidden="true" />
                          <span>ACTIVE · {KOPY_NOTES.license}</span>
                        </span>
                      </div>

                      <div className="repo-metrics">
                        <a
                          href={`${KOPY_NOTES.repoUrl}/stargazers`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="metric-pill"
                          aria-label={`${kopyStats.stars} stars on GitHub`}
                        >
                          <Star size={12} strokeWidth={1.6} className="metric-icon" aria-hidden="true" />
                          <span>{kopyStats.stars}</span>
                        </a>
                        <a
                          href={`${KOPY_NOTES.repoUrl}/forks`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="metric-pill"
                          aria-label={`${kopyStats.forks} forks on GitHub`}
                        >
                          <GitFork size={12} strokeWidth={1.6} className="metric-icon" aria-hidden="true" />
                          <span>{kopyStats.forks}</span>
                        </a>
                      </div>
                    </div>

                    <p className="project-desc">{KOPY_NOTES.subtitle}</p>
                  </div>

                  <div className="project-card-footer">
                    <span className="inline-tech-strip">
                      <Code2 size={12} strokeWidth={1.7} aria-hidden="true" />
                      <span>TYPESCRIPT · ELECTRON · CAPACITOR</span>
                    </span>

                    <div className="project-actions">
                      <a
                        href={KOPY_NOTES.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="chip-btn chip-btn-accent"
                      >
                        <span>Live</span>
                        <ArrowUpRight size={12} strokeWidth={1.8} aria-hidden="true" />
                      </a>
                      <a
                        href={KOPY_NOTES.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="chip-btn"
                      >
                        <Github size={12} strokeWidth={1.6} aria-hidden="true" />
                        <span>Repo</span>
                      </a>
                      <button
                        type="button"
                        className="chip-btn"
                        onClick={() => setSelectedProject(projectWithLiveStats)}
                      >
                        Details
                      </button>
                    </div>
                  </div>
                </article>
              </div>

              <a
                href={PROFILE.githubReposUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="archive-row grid-band"
              >
                <CrossCorners />
                <span>Explore all {repoCount} repositories on GitHub</span>
                <ArrowUpRight size={14} strokeWidth={1.6} aria-hidden="true" />
              </a>
            </section>

            <div className="hatch-band" aria-hidden="true">
              <CrossCorners />
            </div>

            {/* Real Monochrome GitHub Activity + 2x2 Stack */}
            <section id="activity" className="band-stagger band-stagger-3">
              <div className="section-header-band grid-band">
                <CrossCorners />
                <h2 className="section-title-mixed">
                  My activity on <strong>GitHub.</strong>
                </h2>
                <a
                  href={PROFILE.githubProfileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="section-header-link"
                >
                  <span>@ADIxxDEV</span>
                  <ArrowUpRight size={12} strokeWidth={1.6} aria-hidden="true" />
                </a>
              </div>

              <div ref={activityRef} className="activity-block grid-band">
                <CrossCorners />
                <div className="heatmap-months" aria-hidden="true">
                  {monthMarkers.map((m) => (
                    <span
                      key={`${m.col}-${m.label}`}
                      className="heatmap-month-label"
                      style={{ gridColumnStart: m.col }}
                    >
                      {m.label}
                    </span>
                  ))}
                </div>
                <div
                  className="heatmap-grid"
                  role="img"
                  aria-label="GitHub contribution activity grid"
                  onMouseLeave={() => setHoveredDay(null)}
                >
                  {contribData.days.map((day) => (
                    <span
                      key={day.d}
                      className="heat-cell"
                      data-level={day.l}
                      title={`${day.d}: ${day.c} contribution${day.c === 1 ? '' : 's'}`}
                      onMouseEnter={() => setHoveredDay(day)}
                    />
                  ))}
                </div>
                <div className="activity-footer">
                  <span>
                    {hoveredDay
                      ? `${hoveredDay.c} contribution${hoveredDay.c === 1 ? '' : 's'} · ${hoveredDay.d}`
                      : `${contribData.total.toLocaleString()} contributions · last year`}
                  </span>
                  <span className="heat-legend" aria-hidden="true">
                    <span>Less</span>
                    {[0, 1, 2, 3, 4].map((lvl) => (
                      <span
                        key={lvl}
                        className="heat-legend-swatch"
                        style={{ backgroundColor: `var(--heat-${lvl})` }}
                      />
                    ))}
                    <span>More</span>
                  </span>
                </div>
              </div>

              <div className="section-header-band grid-band">
                <CrossCorners />
                <h2 className="section-title-mixed">
                  The <strong>Stack</strong> I build with.
                </h2>
                <span className="section-meta">{PROFILE.studio}</span>
              </div>

              <div ref={stackRef} className="matrix-2x2 grid-band">
                <CrossCorners />
                <span className="cross-node cross-bc" aria-hidden="true" />
                <span className="matrix-center-cross" aria-hidden="true" />
                {STACK_CELLS.map((cell) => (
                  <div key={cell.label} className="matrix-cell">
                    <span className="cell-kicker">{cell.label}</span>
                    <span className="cell-value">{cell.value}</span>
                  </div>
                ))}
              </div>
            </section>

            <div className="hatch-band" aria-hidden="true">
              <CrossCorners />
            </div>

            {/* SayeedJoy-inspired Conversational Contact */}
            <section id="connect" className="band-stagger band-stagger-4">
              <div className="section-header-band grid-band">
                <CrossCorners />
                <h2 className="section-title-mixed">
                  Get in <strong>Touch.</strong>
                </h2>
                <span className="section-meta">Direct</span>
              </div>

              <div className="chat-block grid-band">
                <CrossCorners />
                <div className="chat-row-right">
                  <div className="chat-bubble-out">how do i actually reach you?</div>
                </div>
                <div className="chat-row-left">
                  <div className="chat-bubble-in">
                    <p className="chat-reply-text">
                      easiest is email (<strong>{PROFILE.email}</strong>) — or pick below.
                    </p>
                    <div className="chat-chips">
                      <button type="button" className="chat-chip" onClick={copyEmail}>
                        {copied ? (
                          <Check
                            size={12}
                            strokeWidth={1.8}
                            style={{ color: 'var(--signal-live)' }}
                            aria-hidden="true"
                          />
                        ) : (
                          <Copy size={12} strokeWidth={1.6} aria-hidden="true" />
                        )}
                        <span>{copied ? 'Copied' : 'Email'}</span>
                      </button>
                      {SOCIAL_LINKS.map((link) => (
                        <a
                          key={link.id}
                          href={link.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="chat-chip"
                        >
                          {renderSocialIcon(link.id)}
                          <span>{link.label}</span>
                        </a>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </main>

          <footer className="colophon grid-band">
            <CrossCorners />
            <span>
              © 2026 {PROFILE.fullName} · {PROFILE.handle}
            </span>
            <span>{istTime} IST</span>
          </footer>
        </div>
      </div>

      <div className="dock-wrap">
        <nav className="dock" aria-label="Primary">
          <a
            href="#work"
            className="dock-link"
            aria-current={activeSection === 'work' ? 'location' : undefined}
          >
            <Layers size={13} strokeWidth={1.6} aria-hidden="true" />
            <span>Work</span>
          </a>
          <a
            href="#activity"
            className="dock-link"
            aria-current={activeSection === 'activity' ? 'location' : undefined}
          >
            <Activity size={13} strokeWidth={1.6} aria-hidden="true" />
            <span>Activity</span>
          </a>
          <a
            href="#connect"
            className="dock-link"
            aria-current={activeSection === 'connect' ? 'location' : undefined}
          >
            <Mail size={13} strokeWidth={1.6} aria-hidden="true" />
            <span>Connect</span>
          </a>
          <button type="button" className="dock-cta" onClick={copyEmail}>
            {copied ? (
              <Check size={13} strokeWidth={1.8} aria-hidden="true" />
            ) : (
              <Copy size={13} strokeWidth={1.6} aria-hidden="true" />
            )}
            <span>{copied ? 'Copied' : 'Email'}</span>
          </button>
        </nav>
      </div>

      <ProjectSheet project={selectedProject} onClose={() => setSelectedProject(null)} />
      <CommandMenu
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        onCopyEmail={copyEmail}
        copied={copied}
        onOpenProjectDetails={() => setSelectedProject(projectWithLiveStats)}
        onReplayCursor={() => setAnimRunKey((k) => k + 1)}
      />

      <div className="visually-hidden" aria-live="polite">
        {copied ? 'Email address techdesh5@gmail.com copied to clipboard.' : ''}
      </div>
    </>
  )
}
