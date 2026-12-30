import { useEffect, useRef, useState } from 'preact/hooks'

export default function VoronoiStippling() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    let worker: Worker | undefined
    let cancelled = false

    const image = new Image()
    image.src = '/images/junhyun.jpeg'
    image.onerror = () => {
      if (cancelled) return
      console.warn('VoronoiStippling: could not load /images/junhyun.jpeg')
      setFailed(true)
    }
    image.onload = () => {
      if (cancelled) return
      const { width, height } = image
      canvas.width = width
      canvas.height = height
      // Read pixels off-screen so the source photo never flashes on the visible canvas.
      const scratch = document.createElement('canvas')
      scratch.width = width
      scratch.height = height
      const sctx = scratch.getContext('2d')!
      sctx.drawImage(image, 0, 0, width, height)
      const { data: rgba } = sctx.getImageData(0, 0, width, height)
      const data = new Float64Array(width * height)
      for (let i = 0; i < data.length; ++i) data[i] = Math.max(0, 1 - rgba[i * 4] / 254)

      const css = getComputedStyle(document.documentElement)
      const paper = css.getPropertyValue('--paper').trim() || '#FCF8F7'
      const ink = css.getPropertyValue('--ink').trim() || '#33282A'

      worker = new Worker(new URL('./stippling.worker.js', import.meta.url), { type: 'module' })
      worker.onmessage = ({ data: points }) => {
        ctx.fillStyle = paper
        ctx.fillRect(0, 0, width, height)
        ctx.beginPath()
        for (let i = 0; i < points.length; i += 2) {
          ctx.moveTo(points[i] + 1.5, points[i + 1])
          ctx.arc(points[i], points[i + 1], 1.5, 0, 2 * Math.PI)
        }
        ctx.fillStyle = ink
        ctx.fill()
      }
      worker.postMessage({ data, width, height, n: Math.round((width * height) / 40) })
    }
    return () => {
      cancelled = true
      image.onload = image.onerror = null
      worker?.terminate()
    }
  }, [])

  return <canvas hidden={failed} ref={canvasRef} style={{ maxWidth: '100%', height: 'auto' }} />
}
