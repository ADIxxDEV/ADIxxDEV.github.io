import { useEffect, useRef, useState } from 'react'

interface CreationCursorProps {
  columnRef: React.RefObject<HTMLDivElement | null>
  heroRef: React.RefObject<HTMLElement | null>
  cardRef: React.RefObject<HTMLElement | null>
  activityRef: React.RefObject<HTMLDivElement | null>
  stackRef: React.RefObject<HTMLDivElement | null>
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

function measureRelative(el: HTMLElement, colRect: DOMRect): BoxRect {
  const r = el.getBoundingClientRect()
  return {
    x: Math.round(r.left - colRect.left),
    y: Math.round(r.top - colRect.top),
    w: Math.round(r.width),
    h: Math.round(r.height),
  }
}

export function CreationCursor({
  columnRef,
  heroRef,
  cardRef,
  activityRef,
  stackRef,
  runKey,
}: CreationCursorProps) {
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
    const activity = activityRef.current
    const stack = stackRef.current
    if (!col || !hero || !card || !activity || !stack) return

    const colRect = col.getBoundingClientRect()
    const heroBox = measureRelative(hero, colRect)
    const cardBox = measureRelative(card, colRect)
    const activityBox = measureRelative(activity, colRect)
    const stackBox = measureRelative(stack, colRect)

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

    const TOTAL_MS = 2500
    const handleStartX = cardBox.x + cardBox.w * scaleStartX
    const handleStartY = cardBox.y + cardBox.h * scaleStartY
    const handleEndX = cardBox.x + cardBox.w
    const handleEndY = cardBox.y + cardBox.h
    const activityTargetX = activityBox.x + activityBox.w * 0.72
    const activityTargetY = activityBox.y + activityBox.h * 0.62
    const stackCrossX = stackBox.x + stackBox.w * 0.5
    const stackCrossY = stackBox.y + stackBox.h * 0.5

    rafId = window.requestAnimationFrame(() => {
      if (cancelled) return
      const cursorEl = cursorRef.current
      const boxEl = selectBoxRef.current
      if (!cursorEl || !boxEl) return

      card.style.transformOrigin = 'top left'
      card.style.transform = `scale(${scaleStartX}, ${scaleStartY})`

      // Single continuous GPU-composited cursor timeline across all sections:
      // 0%   -> 16% (400ms): create Hero frame
      // 16%  -> 28% (700ms): glide straight onto Kopy Notes bottom-right corner handle
      // 28%  -> 56% (1400ms): drag handle outward to resize Kopy Notes to 100%
      // 56%  -> 74% (1850ms): continue down across GitHub activity heatmap
      // 74%  -> 88% (2200ms): snap onto Stack matrix center + crosshair
      // 88%  -> 100% (2500ms): settle & fade out gracefully
      const cursorAnim = cursorEl.animate(
        [
          {
            offset: 0,
            opacity: 0,
            transform: `translate3d(${heroBox.x + 22}px, ${heroBox.y + 18}px, 0) scale(0.94)`,
            easing: EASE_OUT,
          },
          {
            offset: 0.16,
            opacity: 1,
            transform: `translate3d(${heroBox.x + heroBox.w * 0.62}px, ${heroBox.y + heroBox.h * 0.54}px, 0) scale(1)`,
            easing: EASE_IN_OUT,
          },
          {
            offset: 0.28,
            opacity: 1,
            transform: `translate3d(${handleStartX}px, ${handleStartY}px, 0) scale(1)`,
            easing: EASE_OUT,
          },
          {
            offset: 0.56,
            opacity: 1,
            transform: `translate3d(${handleEndX}px, ${handleEndY}px, 0) scale(1)`,
            easing: EASE_IN_OUT,
          },
          {
            offset: 0.74,
            opacity: 1,
            transform: `translate3d(${activityTargetX}px, ${activityTargetY}px, 0) scale(1)`,
            easing: EASE_IN_OUT,
          },
          {
            offset: 0.88,
            opacity: 1,
            transform: `translate3d(${stackCrossX}px, ${stackCrossY}px, 0) scale(1)`,
            easing: EASE_OUT,
          },
          {
            offset: 1,
            opacity: 0,
            transform: `translate3d(${stackCrossX + 14}px, ${stackCrossY + 18}px, 0) scale(0.92)`,
          },
        ],
        { duration: TOTAL_MS, fill: 'forwards' },
      )
      animations.push(cursorAnim)

      // Hero frame reveal
      animations.push(
        boxEl.animate(
          [
            { opacity: 0, transform: 'scale(0.93)' },
            { opacity: 1, transform: 'scale(1)' },
          ],
          { duration: 380, easing: EASE_OUT, fill: 'forwards' },
        ),
      )

      // Live dimension counter synced to timeline
      const startPerf = performance.now()
      const updateDims = (now: number) => {
        if (cancelled) return
        const elapsed = now - startPerf
        if (elapsed < 400) {
          const p = Math.min(1, elapsed / 380)
          const eased = 1 - Math.pow(1 - p, 3)
          setDims({
            w: Math.round(heroBox.w * (0.88 + 0.12 * eased)),
            h: Math.round(heroBox.h * (0.88 + 0.12 * eased)),
          })
        } else if (elapsed >= 700 && elapsed <= 1400) {
          const p = Math.min(1, (elapsed - 700) / 700)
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

      // 420ms: Switch selection box to compressed Kopy Notes card as cursor approaches handle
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
        }, 420),
      )

      // 700ms -> 1400ms: Locked resize of Kopy Notes card + selection box
      let cardResizeAnim: Animation | null = null
      timers.push(
        window.setTimeout(() => {
          if (cancelled) return
          const dur = 700
          cardResizeAnim = card.animate(
            [{ transform: `scale(${scaleStartX}, ${scaleStartY})` }, { transform: 'scale(1, 1)' }],
            { duration: dur, easing: EASE_OUT, fill: 'forwards' },
          )
          animations.push(cardResizeAnim)
          animations.push(
            boxEl.animate(
              [{ transform: `scale(${scaleStartX}, ${scaleStartY})` }, { transform: 'scale(1, 1)' }],
              { duration: dur, easing: EASE_OUT, fill: 'forwards' },
            ),
          )
        }, 700),
      )

      // 1420ms: Move selection box onto GitHub activity grid
      timers.push(
        window.setTimeout(() => {
          if (cancelled) return
          if (cardResizeAnim) cardResizeAnim.cancel()
          card.style.transform = ''
          card.style.transformOrigin = ''

          setBoxLabel('github.activity')
          setBoxRect(activityBox)
          setDims({ w: activityBox.w, h: activityBox.h })
          boxEl.getAnimations().forEach((a) => a.cancel())
          boxEl.style.transform = 'scale(1)'
          animations.push(
            boxEl.animate(
              [
                { opacity: 0.7, transform: 'scale(0.97)' },
                { opacity: 1, transform: 'scale(1)' },
              ],
              { duration: 340, easing: EASE_OUT, fill: 'forwards' },
            ),
          )
          animations.push(
            activity.animate(
              [
                { opacity: 0.65, transform: 'scale(0.985)' },
                { opacity: 1, transform: 'scale(1)' },
              ],
              { duration: 380, easing: EASE_OUT },
            ),
          )
        }, 1420),
      )

      // 1860ms: Snap selection onto Stack 2x2 matrix & flash emerald
      timers.push(
        window.setTimeout(() => {
          if (cancelled) return
          setBoxLabel('stack.matrix')
          setBoxRect(stackBox)
          setDims({ w: stackBox.w, h: stackBox.h })
          setSnapped(true)
          boxEl.getAnimations().forEach((a) => a.cancel())
          animations.push(
            boxEl.animate(
              [
                { opacity: 0.85, transform: 'scale(0.97)' },
                { opacity: 1, transform: 'scale(1)' },
              ],
              { duration: 260, easing: EASE_OUT, fill: 'forwards' },
            ),
          )
          animations.push(
            boxEl.animate([{ opacity: 1 }, { opacity: 0 }], {
              duration: 280,
              delay: 320,
              easing: EASE_OUT,
              fill: 'forwards',
            }),
          )
        }, 1860),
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
  }, [columnRef, heroRef, cardRef, activityRef, stackRef, runKey])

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
