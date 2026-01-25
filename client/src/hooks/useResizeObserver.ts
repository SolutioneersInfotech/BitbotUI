import { useEffect, useRef, useState } from "react"
import type { RefObject } from "react"

export function useResizeObserver<T extends HTMLElement>(ref: RefObject<T>) {
  const [height, setHeight] = useState(0)
  const frameRef = useRef<number | null>(null)

  useEffect(() => {
    if (typeof window === "undefined") return
    const element = ref.current
    if (!element || typeof ResizeObserver === "undefined") return

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0]
      if (!entry) return

      const nextHeight = Math.round(entry.contentRect.height)
      if (frameRef.current != null) {
        cancelAnimationFrame(frameRef.current)
      }

      frameRef.current = requestAnimationFrame(() => {
        setHeight((prev) => (Math.abs(prev - nextHeight) > 1 ? nextHeight : prev))
      })
    })

    observer.observe(element)

    return () => {
      observer.disconnect()
      if (frameRef.current != null) {
        cancelAnimationFrame(frameRef.current)
      }
    }
  }, [ref])

  return { height }
}
