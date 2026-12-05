import { createElement, useEffect, useRef, useState } from 'react'
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react'

type RevealProps = HTMLAttributes<HTMLElement> & {
  as?: keyof HTMLElementTagNameMap
  delay?: 0 | 1 | 2 | 3
  className?: string
  children?: ReactNode
}

/** Bước trễ giữa các mức delay, tính bằng mili giây. */
const DELAY_STEP_MS = 80

const callbacks = new WeakMap<Element, () => void>()
let sharedObserver: IntersectionObserver | null = null

function getObserver(): IntersectionObserver {
  if (!sharedObserver) {
    sharedObserver = new IntersectionObserver(
      (entries, obs) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            obs.unobserve(entry.target)
            callbacks.get(entry.target)?.()
            callbacks.delete(entry.target)
          }
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -8% 0px' },
    )
  }
  return sharedObserver
}

function shouldShowImmediately(): boolean {
  if (typeof window === 'undefined') return true
  if (!('IntersectionObserver' in window)) return true
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

/**
 * Hiện dần phần tử khi cuộn tới. Trạng thái đã hiện do React giữ, nên đổi
 * `delay` hay `className` sau đó không làm phần tử ẩn lại.
 */
export function Reveal({
  as = 'div',
  delay = 0,
  className,
  style,
  children,
  ...rest
}: RevealProps) {
  const ref = useRef<HTMLElement | null>(null)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    if (shown) return
    const el = ref.current
    if (!el) return
    if (shouldShowImmediately()) {
      setShown(true)
      return
    }
    const obs = getObserver()
    callbacks.set(el, () => setShown(true))
    obs.observe(el)
    return () => {
      obs.unobserve(el)
      callbacks.delete(el)
    }
  }, [shown])

  const cls = ['u-reveal', shown ? 'is-in' : '', className ?? '']
    .filter(Boolean)
    .join(' ')
  const mergedStyle = {
    ...style,
    '--u-reveal-delay': `${delay * DELAY_STEP_MS}ms`,
  } as CSSProperties

  return createElement(
    as,
    { ...rest, ref, className: cls, style: mergedStyle },
    children,
  )
}
