import { createElement, useEffect, useRef } from 'react'
import type { HTMLAttributes, ReactNode } from 'react'

type RevealProps = HTMLAttributes<HTMLElement> & {
  as?: keyof HTMLElementTagNameMap
  delay?: 0 | 1 | 2 | 3
  className?: string
  children?: ReactNode
}

let sharedObserver: IntersectionObserver | null = null

function getObserver(): IntersectionObserver {
  if (!sharedObserver) {
    sharedObserver = new IntersectionObserver(
      (entries, obs) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in')
            obs.unobserve(entry.target)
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

export function Reveal({
  as = 'div',
  delay = 0,
  className,
  children,
  ...rest
}: RevealProps) {
  const ref = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (shouldShowImmediately()) {
      el.classList.add('is-in')
      return
    }
    const obs = getObserver()
    obs.observe(el)
    return () => obs.unobserve(el)
  }, [])

  const cls = ['u-reveal', delay > 0 ? `u-reveal--d${delay}` : '', className ?? '']
    .filter(Boolean)
    .join(' ')

  return createElement(as, { ...rest, ref, className: cls }, children)
}
