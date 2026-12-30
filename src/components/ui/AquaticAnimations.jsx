import { useEffect, useState } from 'react'

// Bubbles get random sizes and positions, so they are created in the browser after the first
// render. The prerendered HTML then has nothing to disagree with, and the bubbles do not
// jump to new places whenever the page re-renders.
function useRandomItems(count, makeItem) {
  const [items, setItems] = useState([])
  useEffect(() => {
    setItems(Array.from({ length: count }, makeItem))
  }, [count, makeItem])
  return items
}

function makeBubble() {
  const size = 8 + Math.random() * 28
  return {
    width: size,
    height: size,
    left: `${Math.random() * 100}%`,
    animationDuration: `${4 + Math.random() * 6}s`,
    animationDelay: `${Math.random() * 5}s`,
  }
}

function makeStreamBubble() {
  const size = 6 + Math.random() * 16
  return {
    width: size,
    height: size,
    left: `${5 + Math.random() * 90}%`,
    animationDuration: `${2 + Math.random() * 2.5}s`,
    animationDelay: `${Math.random() * 3}s`,
    '--drift': `${(Math.random() - 0.5) * 40}px`,
  }
}

export function Fish({ className = '', color = 'rgba(255,255,255,0.25)', size = 48 }) {
  return (
    <svg
      className={className}
      width={size}
      height={size * 0.6}
      viewBox="0 0 80 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M56 24c0-11 7-18 14-20-3 5-3 13 0 20-7-2-14 9-14 20-5-2-10-3-16-3H12l8-8-8-8h28c6 0 11-1 16-3z"
        fill={color}
      />
      <circle cx="66" cy="22" r="2.5" fill={color} />
    </svg>
  )
}

export function Bubbles({ count = 8 }) {
  const bubbles = useRandomItems(count, makeBubble)
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {bubbles.map((style, i) => (
        <span key={i} className="bubble" style={style} />
      ))}
    </div>
  )
}

export function BubbleStream({ count = 80, width = '10%' }) {
  const bubbles = useRandomItems(count, makeStreamBubble)
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      <div className="absolute inset-y-0 right-0" style={{ width }}>
        {bubbles.map((style, i) => (
          <span key={i} className="bubble-stream" style={style} />
        ))}
      </div>
    </div>
  )
}
