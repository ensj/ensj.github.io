import { useEffect, useRef } from 'preact/hooks'

export default function useEventListener(eventName: string, handler: (e: Event) => void, element?: EventTarget) {
  const saved = useRef(handler)
  saved.current = handler

  useEffect(() => {
    const target = element ?? window
    const listener = (e: Event) => saved.current(e)
    target.addEventListener(eventName, listener)
    return () => target.removeEventListener(eventName, listener)
  }, [eventName, element])
}
