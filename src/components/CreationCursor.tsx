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

    const scaleStartX = 0.84
    const scaleStartY = 0.78

    setSnapped(false)
    setBoxLabel('frame.hero')
    setBoxRect(heroBox)
    setDims({ w: Math.round(heroBox.w * 0.88), h: Math.round(heroBox.h * 0.88) })
    setVisible(true)

    let cancelled = false
    let rafId = 0
    const timers: number[] = []
    const animations: Animation[] = []

    const TOTAL_MS = 1850
    const handleStartX = cardBox.x + cardBox.w * scaleStartX
    const handleStartY = cardBox.y + cardBox.h * scaleStartY
    const handleEndX = cardBox.x + cardBox.w
    const handleEndY = cardBox.y + cardBox.h

    rafId = window.requestAnimationFrame(() => {
      if (cancelled) return
      const cursorEl = cursorRef.current
      const boxEl = selectBoxRef.current
      if (!cursorEl || !boxEl) return

      card.style.transformOrigin = 'top left'
      card.style.transform = `scale(${scaleStartX}, ${scaleStartY})`

      // Single continuous GPU-composited cursor timeline:
      // 0% -> 24%: create hero frame
      // 24% -> 40%: glide straight onto Kopy Notes bottom-right corner handle
      // 40% -> 76%: drag corner handle outward to resize card to 100%
      // 76% -> 100%: pause on snap, then fade away gracefully
      const cursorAnim = cursorEl.animate(
        [
          {
            offset: 0,
            opacity: 0,
            transform: `translate3d(${heroBox.x + 22}px, ${heroBox.y + 18}px, 0) scale(0.94)`,
            easing: EASE_OUT,
          },
          {
            offset: 0.24,
            opacity: 1,
            transform: `translate3d(${heroBox.x + heroBox.w * 0.62}px, ${heroBox.y + heroBox.h * 0.54}px, 0) scale(1)`,
            easing: 'cubic-bezier(0.77, 0, 0.175, 1)',
          },
          {
            offset: 0.4,
            opacity: 1,
            transform: `translate3d(${handleStartX}px, ${handleStartY}px, 0) scale(1)`,
            easing: EASE_OUT,
          },
          {
            offset: 0.76,
            opacity: 1,
            transform: `translate3d(${handleEndX}px, ${handleEndY}px, 0) scale(1)`,
            easing: EASE_OUT,
          },
          {
            offset: 0.86,
            opacity: 1,
            transform: `translate3d(${handleEndX}px, ${handleEndY}px, 0) scale(1)`,
            easing: EASE_OUT,
          },
          {
            offset: 1,
            opacity: 0,
            transform: `translate3d(${handleEndX + 16}px, ${handleEndY + 22}px, 0) scale(0.92)`,
          },
        ],
        { duration: TOTAL_MS, fill: 'forwards' },
      )
      animations.push(cursorAnim)

      // Hero frame reveal (0 -> 440ms)
      const heroBoxAnim = boxEl.animate(
        [
          { opacity: 0, transform: 'scale(0.92)' },
          { opacity: 1, transform: 'scale(1)' },
        ],
        { duration: 420, easing: EASE_OUT, fill: 'forwards' },
      )
      animations.push(heroBoxAnim)

      // Synchronized live dimension readout + card resize at 40% (740ms) -> 76% (1406ms)
      const startPerf = performance.now()
      const updateDims = (now: number) => {
        if (cancelled) return
        const elapsed = now - startPerf
        if (elapsed < 480) {
          const p = Math.min(1, elapsed / 420)
          const eased = 1 - Math.pow(1 - p, 3)
          setDims({
            w: Math.round(heroBox.w * (0.88 + 0.12 * eased)),
            h: Math.round(heroBox.h * (0.88 + 0.12 * eased)),
          })
        } else if (elapsed >= 740 && elapsed <= 1420) {
          const p = Math.min(1, (elapsed - 740) / 666)
          const eased = 1 - Math.pow(1 - p, 3)
          setDims({
            w: Math.round(cardBox.w * (scaleStartX + (1 - scaleStartX) * eased)),
            h: Math.round(cardBox.h * (scaleStartY + (1 - scaleStartY) * eased)),
          })
        }
        if (elapsed < TOTAL_MS) {
          rafId = window.requestAnimationFrame(updateDims)
        }
      }
      rafId = window.requestAnimationFrame(updateDims)

      // Switch selection box onto Kopy Notes card as cursor approaches handle (480ms)
      timers.push(
        window.setTimeout(() => {
          if (cancelled) return
          setBoxLabel('kopy-notes.card')
          setBoxRect(cardBox)
          setDims({
            w: Math.round(cardBox.w * scaleStartX),
            h: Math.round(cardBox.h * scaleStartY),
          })
          boxEl.getAnimations().forEach((a) => a.cancel())
          boxEl.style.transform = `scale(${scaleStartX}, ${scaleStartY})`
          boxEl.style.opacity = '1'
        }, 480),
      )

      // Locked resize of Kopy Notes card + selection box (740ms -> 1406ms)
      timers.push(
        window.setTimeout(() => {
          if (cancelled) return
          const dur = 666
          animations.push(
            card.animate(
              [{ transform: `scale(${scaleStartX}, ${scaleStartY})` }, { transform: 'scale(1, 1)' }],
              { duration: dur, easing: EASE_OUT, fill: 'forwards' },
            ),
          )
          animations.push(
            boxEl.animate(
              [{ transform: `scale(${scaleStartX}, ${scaleStartY})` }, { transform: 'scale(1, 1)' }],
              { duration: dur, easing: EASE_OUT, fill: 'forwards' },
            ),
          )
        }, 740),
      )

      // Snap flash (1410ms) + fade selection out (1580ms -> 1850ms)
      timers.push(
        window.setTimeout(() => {
          if (cancelled) return
          setSnapped(true)
          card.style.transform = ''
          card.style.transformOrigin = ''
          animations.push(
            boxEl.animate([{ opacity: 1 }, { opacity: 0 }], {
              duration: 280,
              delay: 140,
              easing: EASE_OUT,
              fill: 'forwards',
            }),
          )
        }, 1410),
      )

      timers.push(
        window.setTimeout(() => {
          if (!cancelled) setVisible(false)
        }, TOTAL_MS + 60),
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
