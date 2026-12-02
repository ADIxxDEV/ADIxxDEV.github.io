import { useEffect, useRef, useState } from 'react'

interface CreationCursorProps {
  columnRef: React.RefObject<HTMLDivElement | null>
  heroRef: React.RefObject<HTMLElement | null>
  cardRef: React.RefObject<HTMLElement | null>
  runKey: number
}

interface BoxRect {
  x: number
  y: number
  w: number
  h: number
}

const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)'
const EASE_IN_OUT = 'cubic-bezier(0.77, 0, 0.175, 1)'

export function CreationCursor({ columnRef, heroRef, cardRef, runKey }: CreationCursorProps) {
  const [visible, setVisible] = useState(false)
  const [boxRect, setBoxRect] = useState<BoxRect | null>(null)
  const [dims, setDims] = useState<{ w: number; h: number }>({ w: 0, h: 0 })
  const [snapped, setSnapped] = useState(false)
  const [boxLabel, setBoxLabel] = useState('frame.hero')

  const cursorRef = useRef<HTMLDivElement | null>(null)
  const selectBoxRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(false)
      return
    }

    const col = columnRef.current
    const hero = heroRef.current
    const card = cardRef.current
    if (!col || !hero || !card) return

    const colRect = col.getBoundingClientRect()
    const hRect = hero.getBoundingClientRect()
    const cRect = card.getBoundingClientRect()

    const heroBox: BoxRect = {
      x: Math.round(hRect.left - colRect.left),
      y: Math.round(hRect.top - colRect.top),
      w: Math.round(hRect.width),
      h: Math.round(hRect.height),
    }

    const cardBox: BoxRect = {
      x: Math.round(cRect.left - colRect.left),
      y: Math.round(cRect.top - colRect.top),
      w: Math.round(cRect.width),
      h: Math.round(cRect.height),
    }

    setSnapped(false)
    setBoxLabel('frame.hero')
    setBoxRect(heroBox)
    setDims({ w: Math.round(heroBox.w * 0.88), h: Math.round(heroBox.h * 0.88) })
    setVisible(true)

    let cancelled = false
    let rafId = 0
    const timers: number[] = []
    const animations: Animation[] = []

    // Wait one frame so overlay refs mount with heroBox dimensions
    rafId = window.requestAnimationFrame(() => {
      if (cancelled) return
      const cursorEl = cursorRef.current
      const boxEl = selectBoxRef.current
      if (!cursorEl || !boxEl) return

      const scaleStartX = 0.84
      const scaleStartY = 0.78

      // Phase 1: Hero creation sweep (0 -> 520ms)
      card.style.transformOrigin = 'top left'
      card.style.transform = `scale(${scaleStartX}, ${scaleStartY})`

      const boxCreate = boxEl.animate(
        [
          { opacity: 0, transform: 'scale(0.92)' },
          { opacity: 1, transform: 'scale(1)' },
        ],
        { duration: 420, easing: EASE_OUT, fill: 'forwards' },
      )
      animations.push(boxCreate)

      const cursorHero = cursorEl.animate(
        [
          {
            opacity: 0,
            transform: `translate3d(${heroBox.x + 24}px, ${heroBox.y + 18}px, 0) scale(0.94)`,
          },
          {
            opacity: 1,
            transform: `translate3d(${heroBox.x + heroBox.w * 0.64}px, ${heroBox.y + heroBox.h * 0.56}px, 0) scale(1)`,
          },
        ],
        { duration: 460, easing: EASE_OUT, fill: 'forwards' },
      )
      animations.push(cursorHero)

      // Animate hero width readout
      const startTime = performance.now()
      const tickHeroDims = (now: number) => {
        if (cancelled) return
        const p = Math.min(1, (now - startTime) / 420)
        const eased = 1 - Math.pow(1 - p, 3)
        setDims({
          w: Math.round(heroBox.w * (0.86 + 0.14 * eased)),
          h: Math.round(heroBox.h * (0.86 + 0.14 * eased)),
        })
        if (p < 1) {
          rafId = window.requestAnimationFrame(tickHeroDims)
        }
      }
      rafId = window.requestAnimationFrame(tickHeroDims)

      // Phase 2: Move cursor to Kopy Notes bottom-right corner handle (520ms)
      timers.push(
        window.setTimeout(() => {
          if (cancelled) return
          setBoxLabel('kopy-notes.card')
          setBoxRect(cardBox)
          setDims({
            w: Math.round(cardBox.w * scaleStartX),
            h: Math.round(cardBox.h * scaleStartY),
          })

          const handleStartX = cardBox.x + cardBox.w * scaleStartX
          const handleStartY = cardBox.y + cardBox.h * scaleStartY
          const handleEndX = cardBox.x + cardBox.w
          const handleEndY = cardBox.y + cardBox.h

          const boxSnapToStart = boxEl.animate(
            [
              { opacity: 0.75, transform: `scale(${scaleStartX}, ${scaleStartY})` },
              { opacity: 1, transform: `scale(${scaleStartX}, ${scaleStartY})` },
            ],
            { duration: 220, easing: EASE_OUT, fill: 'forwards' },
          )
          animations.push(boxSnapToStart)

          const cursorToHandle = cursorEl.animate(
            [
              {
                opacity: 1,
                transform: `translate3d(${heroBox.x + heroBox.w * 0.64}px, ${heroBox.y + heroBox.h * 0.56}px, 0)`,
              },
              {
                opacity: 1,
                transform: `translate3d(${handleStartX}px, ${handleStartY}px, 0)`,
              },
            ],
            { duration: 300, easing: EASE_IN_OUT, fill: 'forwards' },
          )
          animations.push(cursorToHandle)

          // Phase 3: Resize card + selection box + cursor locked together (840ms -> 1540ms)
          timers.push(
            window.setTimeout(() => {
              if (cancelled) return
              const resizeDuration = 660

              const cardResize = card.animate(
                [
                  { transform: `scale(${scaleStartX}, ${scaleStartY})` },
                  { transform: 'scale(1, 1)' },
                ],
                { duration: resizeDuration, easing: EASE_OUT, fill: 'forwards' },
              )
              animations.push(cardResize)

              const boxResize = boxEl.animate(
                [
                  { transform: `scale(${scaleStartX}, ${scaleStartY})` },
                  { transform: 'scale(1, 1)' },
                ],
                { duration: resizeDuration, easing: EASE_OUT, fill: 'forwards' },
              )
              animations.push(boxResize)

              const cursorResize = cursorEl.animate(
                [
                  { transform: `translate3d(${handleStartX}px, ${handleStartY}px, 0)` },
                  { transform: `translate3d(${handleEndX}px, ${handleEndY}px, 0)` },
                ],
                { duration: resizeDuration, easing: EASE_OUT, fill: 'forwards' },
              )
              animations.push(cursorResize)

              const resizeStart = performance.now()
              const tickResizeDims = (now: number) => {
                if (cancelled) return
                const p = Math.min(1, (now - resizeStart) / resizeDuration)
                const eased = 1 - Math.pow(1 - p, 3)
                setDims({
                  w: Math.round(cardBox.w * (scaleStartX + (1 - scaleStartX) * eased)),
                  h: Math.round(cardBox.h * (scaleStartY + (1 - scaleStartY) * eased)),
                })
                if (p < 1) {
                  rafId = window.requestAnimationFrame(tickResizeDims)
                }
              }
              rafId = window.requestAnimationFrame(tickResizeDims)

              // Phase 4: Snap flash & graceful exit (1540ms -> 2080ms)
              timers.push(
                window.setTimeout(() => {
                  if (cancelled) return
                  setSnapped(true)
                  card.style.transform = ''
                  card.style.transformOrigin = ''

                  const boxOut = boxEl.animate([{ opacity: 1 }, { opacity: 0 }], {
                    duration: 320,
                    delay: 140,
                    easing: EASE_OUT,
                    fill: 'forwards',
                  })
                  animations.push(boxOut)

                  const cursorOut = cursorEl.animate(
                    [
                      { opacity: 1, transform: `translate3d(${handleEndX}px, ${handleEndY}px, 0) scale(1)` },
                      {
                        opacity: 0,
                        transform: `translate3d(${handleEndX + 18}px, ${handleEndY + 26}px, 0) scale(0.92)`,
                      },
                    ],
                    { duration: 360, delay: 140, easing: EASE_OUT, fill: 'forwards' },
                  )
                  animations.push(cursorOut)

                  timers.push(
                    window.setTimeout(() => {
                      if (!cancelled) setVisible(false)
                    }, 540),
                  )
                }, resizeDuration + 20),
              )
            }, 320),
          )
        }, 480),
      )
    })

    return () => {
      cancelled = true
      window.cancelAnimationFrame(rafId)
      timers.forEach((t) => window.clearTimeout(t))
      animations.forEach((a) => a.cancel())
      if (card) {
        card.style.transform = ''
        card.style.transformOrigin = ''
      }
    }
  }, [columnRef, heroRef, cardRef, runKey])

  if (!visible || !boxRect) return null

  return (
    <div className="creation-overlay" aria-hidden="true">
      <div
        ref={selectBoxRef}
        className={`creation-selection ${snapped ? 'is-snapped' : ''}`}
        style={{
          left: `${boxRect.x}px`,
          top: `${boxRect.y}px`,
          width: `${boxRect.w}px`,
          height: `${boxRect.h}px`,
          transformOrigin: 'top left',
        }}
      >
        <span className="sel-tag">{boxLabel}</span>
        <span className="sel-handle sel-tl" />
        <span className="sel-handle sel-tr" />
        <span className="sel-handle sel-bl" />
        <span className="sel-handle sel-br" />
        <span className="sel-dims">
          {dims.w} × {dims.h}
        </span>
      </div>

      <div ref={cursorRef} className="creation-cursor">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
          <path
            d="M4.5 3.5L11 20.5L13.7 13.8L20.5 11L4.5 3.5Z"
            fill="#09090B"
            stroke="#F4F4F5"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
        </svg>
        <span className="cursor-badge">aditya</span>
      </div>
    </div>
  )
}
