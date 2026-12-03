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

interface SceneMeasurements {
  id: number
  heroBox: BoxRect
  cardBox: BoxRect
  activityBox: BoxRect
  stackBox: BoxRect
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
  const [scene, setScene] = useState<SceneMeasurements | null>(null)
  const [boxRect, setBoxRect] = useState<BoxRect | null>(null)
  const [dims, setDims] = useState<{ w: number; h: number }>({ w: 0, h: 0 })
  const [snapped, setSnapped] = useState(false)
  const [boxLabel, setBoxLabel] = useState('frame.hero')

  const cursorRef = useRef<HTMLDivElement | null>(null)
  const selectBoxRef = useRef<HTMLDivElement | null>(null)

  // Phase 1: Measure layout once fonts/paint settle, then commit `scene` so refs exist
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
      const card = cardRef.current
      const activity = activityRef.current
      const stack = stackRef.current
      if (!col || !hero || !card || !activity || !stack) return

      const colRect = col.getBoundingClientRect()
      const heroBox = measureRelative(hero, colRect)
      const cardBox = measureRelative(card, colRect)
      const activityBox = measureRelative(activity, colRect)
      const stackBox = measureRelative(stack, colRect)

      setSnapped(false)
      setBoxLabel('frame.hero')
      setBoxRect(heroBox)
      setDims({ w: Math.round(heroBox.w * 0.78), h: Math.round(heroBox.h * 0.78) })
      setScene({
        id: runKey + 1,
        heroBox,
        cardBox,
        activityBox,
        stackBox,
      })
    }, 80)

    return () => {
      cancelled = true
      window.clearTimeout(startTimer)
    }
  }, [columnRef, heroRef, cardRef, activityRef, stackRef, runKey])

  // Phase 2: Runs strictly AFTER `scene` renders into DOM so cursorRef & selectBoxRef are guaranteed non-null
  useEffect(() => {
    if (!scene) return

    const cursorEl = cursorRef.current
    const boxEl = selectBoxRef.current
    const hero = heroRef.current
    const card = cardRef.current
    const activity = activityRef.current
    if (!cursorEl || !boxEl || !hero || !card || !activity) {
      setScene(null)
      return
    }

    const { heroBox, cardBox, activityBox, stackBox } = scene

    const heroStartScale = 0.82
    const heroHandleStartX = heroBox.x + heroBox.w * heroStartScale
    const heroHandleStartY = heroBox.y + heroBox.h * heroStartScale
    const heroHandleEndX = heroBox.x + heroBox.w
    const heroHandleEndY = heroBox.y + heroBox.h

    const cardScaleX = 0.78
    const cardScaleY = 0.72
    const cardHandleStartX = cardBox.x + cardBox.w * cardScaleX
    const cardHandleStartY = cardBox.y + cardBox.h * cardScaleY
    const cardHandleEndX = cardBox.x + cardBox.w
    const cardHandleEndY = cardBox.y + cardBox.h

    const activityTargetX = activityBox.x + activityBox.w * 0.78
    const activityTargetY = activityBox.y + activityBox.h * 0.65
    const stackCrossX = stackBox.x + stackBox.w * 0.5
    const stackCrossY = stackBox.y + stackBox.h * 0.5

    const TOTAL_MS = 2700
    let cancelled = false
    let rafId = 0
    const timers: number[] = []
    const animations: Animation[] = []

    hero.style.transformOrigin = 'top left'
    card.style.transformOrigin = 'top left'
    card.style.transform = `scale(${cardScaleX}, ${cardScaleY})`

    // Continuous GPU-composited cursor movement across all 4 sections:
    // 0%   -> 20% (540ms): drag-create Hero frame from 82% -> 100%
    // 20%  -> 32% (864ms): glide to Kopy Notes bottom-right corner handle
    // 32%  -> 60% (1620ms): drag corner handle outward to resize Kopy Notes 78%x72% -> 100%
    // 60%  -> 76% (2052ms): sweep across GitHub contribution grid
    // 76%  -> 90% (2430ms): snap onto Stack 2x2 center crosshair
    // 90%  -> 100% (2700ms): lift & fade out cleanly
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
          offset: 0.2,
          opacity: 1,
          transform: `translate3d(${heroHandleEndX}px, ${heroHandleEndY}px, 0) scale(1)`,
          easing: EASE_IN_OUT,
        },
        {
          offset: 0.32,
          opacity: 1,
          transform: `translate3d(${cardHandleStartX}px, ${cardHandleStartY}px, 0) scale(1)`,
          easing: EASE_OUT,
        },
        {
          offset: 0.6,
          opacity: 1,
          transform: `translate3d(${cardHandleEndX}px, ${cardHandleEndY}px, 0) scale(1)`,
          easing: EASE_IN_OUT,
        },
        {
          offset: 0.76,
          opacity: 1,
          transform: `translate3d(${activityTargetX}px, ${activityTargetY}px, 0) scale(1)`,
          easing: EASE_IN_OUT,
        },
        {
          offset: 0.9,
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

    // Stage 1 (0 -> 540ms): Drag-create Hero frame
    const heroBoxAnim = boxEl.animate(
      [
        { opacity: 0.2, transform: `scale(${heroStartScale})` },
        { opacity: 1, transform: 'scale(1)' },
      ],
      { duration: 540, easing: EASE_OUT, fill: 'forwards' },
    )
    animations.push(heroBoxAnim)

    const heroRevealAnim = hero.animate(
      [
        { opacity: 0.75, transform: 'scale(0.96)' },
        { opacity: 1, transform: 'scale(1)' },
      ],
      { duration: 540, easing: EASE_OUT },
    )
    animations.push(heroRevealAnim)

    // Synchronized live pixel dimension counter
    const startPerf = performance.now()
    const tickDims = (now: number) => {
      if (cancelled) return
      const elapsed = now - startPerf
      if (elapsed <= 540) {
        const p = Math.min(1, elapsed / 540)
        const eased = 1 - Math.pow(1 - p, 3)
        setDims({
          w: Math.round(heroBox.w * (heroStartScale + (1 - heroStartScale) * eased)),
          h: Math.round(heroBox.h * (heroStartScale + (1 - heroStartScale) * eased)),
        })
      } else if (elapsed >= 864 && elapsed <= 1620) {
        const p = Math.min(1, (elapsed - 864) / 756)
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

    // Stage 2 (560ms): Switch selection frame onto compressed Kopy Notes card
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
      }, 560),
    )

    // Stage 2b (864ms -> 1620ms): Locked drag-resize of Kopy Notes + selection frame
    let cardResizeAnim: Animation | null = null
    timers.push(
      window.setTimeout(() => {
        if (cancelled) return
        const dur = 756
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
      }, 864),
    )

    // Stage 3 (1630ms): Frame GitHub activity grid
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
              { opacity: 0.7, transform: 'scale(0.96)' },
              { opacity: 1, transform: 'scale(1)' },
            ],
            { duration: 360, easing: EASE_OUT, fill: 'forwards' },
          ),
        )
        animations.push(
          activity.animate(
            [
              { opacity: 0.65, transform: 'scale(0.98)' },
              { opacity: 1, transform: 'scale(1)' },
            ],
            { duration: 400, easing: EASE_OUT },
          ),
        )
      }, 1630),
    )

    // Stage 4 (2060ms): Snap onto Stack 2x2 center crosshair & fade out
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
            { duration: 280, easing: EASE_OUT, fill: 'forwards' },
          ),
        )
        animations.push(
          boxEl.animate([{ opacity: 1 }, { opacity: 0 }], {
            duration: 280,
            delay: 340,
            easing: EASE_OUT,
            fill: 'forwards',
          }),
        )
      }, 2060),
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
  }, [scene, heroRef, cardRef, activityRef])

  if (!scene || !boxRect) return null

  const initialCursorX = scene.heroBox.x + Math.round(scene.heroBox.w * 0.82)
  const initialCursorY = scene.heroBox.y + Math.round(scene.heroBox.h * 0.82)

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
