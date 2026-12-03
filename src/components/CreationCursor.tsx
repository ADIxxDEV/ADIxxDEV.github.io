import { useEffect, useRef, useState } from 'react'

interface CreationCursorProps {
  columnRef: React.RefObject<HTMLDivElement | null>
  heroRef: React.RefObject<HTMLElement | null>
  aboutRef: React.RefObject<HTMLElement | null>
  cardRef: React.RefObject<HTMLElement | null>
  runKey: number
}

interface BoxRect {
  x: number
  y: number
  w: number
  h: number
}

interface SceneMeasurements {
  id: number
  heroBox: BoxRect
  aboutBox: BoxRect
  cardBox: BoxRect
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
  aboutRef,
  cardRef,
  runKey,
}: CreationCursorProps) {
  const [scene, setScene] = useState<SceneMeasurements | null>(null)
  const [boxRect, setBoxRect] = useState<BoxRect | null>(null)
  const [dims, setDims] = useState<{ w: number; h: number }>({ w: 0, h: 0 })
  const [snapped, setSnapped] = useState(false)
  const [boxLabel, setBoxLabel] = useState('frame.hero')

  const cursorRef = useRef<HTMLDivElement | null>(null)
  const selectBoxRef = useRef<HTMLDivElement | null>(null)

  // Phase 1: Measure visible top bands without ever scrolling the viewport
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setScene(null)
      return
    }

    let cancelled = false
    const startTimer = window.setTimeout(() => {
      if (cancelled) return
      const col = columnRef.current
      const hero = heroRef.current
      const about = aboutRef.current
      const card = cardRef.current
      if (!col || !hero || !about || !card) return

      const colRect = col.getBoundingClientRect()
      const heroBox = measureRelative(hero, colRect)
      const aboutBox = measureRelative(about, colRect)
      const cardBox = measureRelative(card, colRect)

      setSnapped(false)
      setBoxLabel('frame.hero')
      setBoxRect(heroBox)
      setDims({ w: Math.round(heroBox.w * 0.84), h: Math.round(heroBox.h * 0.84) })
      setScene({
        id: runKey + 1,
        heroBox,
        aboutBox,
        cardBox,
      })
    }, 80)

    return () => {
      cancelled = true
      window.clearTimeout(startTimer)
    }
  }, [columnRef, heroRef, aboutRef, cardRef, runKey])

  // Phase 2: Runs strictly after `scene` commits; keeps all motion cleanly within Hero -> About -> Kopy Notes
  useEffect(() => {
    if (!scene) return

    const cursorEl = cursorRef.current
    const boxEl = selectBoxRef.current
    const hero = heroRef.current
    const about = aboutRef.current
    const card = cardRef.current
    if (!cursorEl || !boxEl || !hero || !about || !card) {
      setScene(null)
      return
    }

    const { heroBox, aboutBox, cardBox } = scene

    const heroStartScale = 0.84
    const heroHandleStartX = heroBox.x + heroBox.w * heroStartScale
    const heroHandleStartY = heroBox.y + heroBox.h * heroStartScale
    const heroHandleEndX = heroBox.x + heroBox.w
    const heroHandleEndY = heroBox.y + heroBox.h

    const aboutTargetX = aboutBox.x + aboutBox.w * 0.72
    const aboutTargetY = aboutBox.y + aboutBox.h * 0.58

    const cardScaleX = 0.78
    const cardScaleY = 0.72
    const cardHandleStartX = cardBox.x + cardBox.w * cardScaleX
    const cardHandleStartY = cardBox.y + cardBox.h * cardScaleY
    const cardHandleEndX = cardBox.x + cardBox.w
    const cardHandleEndY = cardBox.y + cardBox.h

    const TOTAL_MS = 2300
    let cancelled = false
    let rafId = 0
    const timers: number[] = []
    const animations: Animation[] = []

    hero.style.transformOrigin = 'top left'
    card.style.transformOrigin = 'top left'
    card.style.transform = `scale(${cardScaleX}, ${cardScaleY})`

    // Continuous GPU-composited timeline staying cleanly inside the top viewport:
    // 0%   -> 22% (506ms): drag-create Hero frame
    // 22%  -> 40% (920ms): glide through About Me ("Flexing")
    // 40%  -> 52% (1196ms): latch onto Kopy Notes bottom-right corner handle
    // 52%  -> 84% (1932ms): drag handle outward to resize Kopy Notes 78%x72% -> 100%
    // 84%  -> 100% (2300ms): snap emerald & fade out gracefully
    const cursorAnim = cursorEl.animate(
      [
        {
          offset: 0,
          opacity: 0,
          transform: `translate3d(${heroHandleStartX}px, ${heroHandleStartY}px, 0) scale(0.94)`,
          easing: EASE_OUT,
        },
        {
          offset: 0.06,
          opacity: 1,
          transform: `translate3d(${heroHandleStartX}px, ${heroHandleStartY}px, 0) scale(1)`,
          easing: EASE_OUT,
        },
        {
          offset: 0.22,
          opacity: 1,
          transform: `translate3d(${heroHandleEndX}px, ${heroHandleEndY}px, 0) scale(1)`,
          easing: EASE_IN_OUT,
        },
        {
          offset: 0.4,
          opacity: 1,
          transform: `translate3d(${aboutTargetX}px, ${aboutTargetY}px, 0) scale(1)`,
          easing: EASE_IN_OUT,
        },
        {
          offset: 0.52,
          opacity: 1,
          transform: `translate3d(${cardHandleStartX}px, ${cardHandleStartY}px, 0) scale(1)`,
          easing: EASE_OUT,
        },
        {
          offset: 0.84,
          opacity: 1,
          transform: `translate3d(${cardHandleEndX}px, ${cardHandleEndY}px, 0) scale(1)`,
          easing: EASE_OUT,
        },
        {
          offset: 0.92,
          opacity: 1,
          transform: `translate3d(${cardHandleEndX}px, ${cardHandleEndY}px, 0) scale(1)`,
          easing: EASE_OUT,
        },
        {
          offset: 1,
          opacity: 0,
          transform: `translate3d(${cardHandleEndX + 12}px, ${cardHandleEndY + 14}px, 0) scale(0.92)`,
        },
      ],
      { duration: TOTAL_MS, fill: 'forwards' },
    )
    animations.push(cursorAnim)

    // Stage 1 (0 -> 506ms): Drag-create Hero frame
    animations.push(
      boxEl.animate(
        [
          { opacity: 0.2, transform: `scale(${heroStartScale})` },
          { opacity: 1, transform: 'scale(1)' },
        ],
        { duration: 506, easing: EASE_OUT, fill: 'forwards' },
      ),
    )

    animations.push(
      hero.animate(
        [
          { opacity: 0.78, transform: 'scale(0.97)' },
          { opacity: 1, transform: 'scale(1)' },
        ],
        { duration: 506, easing: EASE_OUT },
      ),
    )

    // Live pixel dimension readout
    const startPerf = performance.now()
    const tickDims = (now: number) => {
      if (cancelled) return
      const elapsed = now - startPerf
      if (elapsed <= 506) {
        const p = Math.min(1, elapsed / 506)
        const eased = 1 - Math.pow(1 - p, 3)
        setDims({
          w: Math.round(heroBox.w * (heroStartScale + (1 - heroStartScale) * eased)),
          h: Math.round(heroBox.h * (heroStartScale + (1 - heroStartScale) * eased)),
        })
      } else if (elapsed >= 1196 && elapsed <= 1932) {
        const p = Math.min(1, (elapsed - 1196) / 736)
        const eased = 1 - Math.pow(1 - p, 3)
        setDims({
          w: Math.round(cardBox.w * (cardScaleX + (1 - cardScaleX) * eased)),
          h: Math.round(cardBox.h * (cardScaleY + (1 - cardScaleY) * eased)),
        })
      }
      if (elapsed < TOTAL_MS) {
        rafId = window.requestAnimationFrame(tickDims)
      }
    }
    rafId = window.requestAnimationFrame(tickDims)

    // Stage 2 (530ms): Frame About Me section
    timers.push(
      window.setTimeout(() => {
        if (cancelled) return
        setBoxLabel('about.me')
        setBoxRect(aboutBox)
        setDims({ w: aboutBox.w, h: aboutBox.h })
        boxEl.getAnimations().forEach((a) => a.cancel())
        animations.push(
          boxEl.animate(
            [
              { opacity: 0.75, transform: 'scale(0.97)' },
              { opacity: 1, transform: 'scale(1)' },
            ],
            { duration: 340, easing: EASE_OUT, fill: 'forwards' },
          ),
        )
        animations.push(
          about.animate(
            [
              { opacity: 0.72, transform: 'scale(0.985)' },
              { opacity: 1, transform: 'scale(1)' },
            ],
            { duration: 360, easing: EASE_OUT },
          ),
        )
      }, 530),
    )

    // Stage 3a (940ms): Switch selection frame onto compressed Kopy Notes card
    timers.push(
      window.setTimeout(() => {
        if (cancelled) return
        setBoxLabel('kopy-notes.card')
        setBoxRect(cardBox)
        setDims({
          w: Math.round(cardBox.w * cardScaleX),
          h: Math.round(cardBox.h * cardScaleY),
        })
        boxEl.getAnimations().forEach((a) => a.cancel())
        boxEl.style.transform = `scale(${cardScaleX}, ${cardScaleY})`
        boxEl.style.opacity = '1'
      }, 940),
    )

    // Stage 3b (1196ms -> 1932ms): Locked drag-resize of Kopy Notes + selection frame
    let cardResizeAnim: Animation | null = null
    timers.push(
      window.setTimeout(() => {
        if (cancelled) return
        const dur = 736
        cardResizeAnim = card.animate(
          [{ transform: `scale(${cardScaleX}, ${cardScaleY})` }, { transform: 'scale(1, 1)' }],
          { duration: dur, easing: EASE_OUT, fill: 'forwards' },
        )
        animations.push(cardResizeAnim)
        animations.push(
          boxEl.animate(
            [{ transform: `scale(${cardScaleX}, ${cardScaleY})` }, { transform: 'scale(1, 1)' }],
            { duration: dur, easing: EASE_OUT, fill: 'forwards' },
          ),
        )
      }, 1196),
    )

    // Stage 4 (1940ms): Snap emerald & fade selection out cleanly
    timers.push(
      window.setTimeout(() => {
        if (cancelled) return
        if (cardResizeAnim) cardResizeAnim.cancel()
        card.style.transform = ''
        card.style.transformOrigin = ''
        setSnapped(true)
        animations.push(
          boxEl.animate([{ opacity: 1 }, { opacity: 0 }], {
            duration: 240,
            delay: 140,
            easing: EASE_OUT,
            fill: 'forwards',
          }),
        )
      }, 1940),
    )

    timers.push(
      window.setTimeout(() => {
        if (!cancelled) setScene(null)
      }, TOTAL_MS + 60),
    )

    return () => {
      cancelled = true
      window.cancelAnimationFrame(rafId)
      timers.forEach((t) => window.clearTimeout(t))
      animations.forEach((a) => a.cancel())
      hero.style.transform = ''
      hero.style.transformOrigin = ''
      card.style.transform = ''
      card.style.transformOrigin = ''
    }
  }, [scene, heroRef, aboutRef, cardRef])

  if (!scene || !boxRect) return null

  const initialCursorX = scene.heroBox.x + Math.round(scene.heroBox.w * 0.84)
  const initialCursorY = scene.heroBox.y + Math.round(scene.heroBox.h * 0.84)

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

      <div
        ref={cursorRef}
        className="creation-cursor"
        style={{
          opacity: 0,
          transform: `translate3d(${initialCursorX}px, ${initialCursorY}px, 0)`,
        }}
      >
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
