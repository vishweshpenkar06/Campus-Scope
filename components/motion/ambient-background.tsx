'use client'

import { motion, useReducedMotion } from 'framer-motion'

// Living background (IMP2.0 polish): drifting gradient blobs, birds crossing
// the sky, wandering butterflies, and (in dark sections) fireflies. Purely
// decorative: aria-hidden, pointer-events-none, and gone under
// prefers-reduced-motion (CSS kill-switch + guards below).

const BIRDS = [
  { top: '22%', width: 46, duration: 26, delay: 0, bobDelay: 0 },
  { top: '30%', width: 32, duration: 34, delay: 8, bobDelay: 0.9 },
  { top: '38%', width: 58, duration: 42, delay: 17, bobDelay: 1.7 },
]

function Butterfly({ tone, duration }: { tone: string; duration: number }) {
  return (
    <motion.div
      aria-hidden="true"
      className="flex items-center"
      animate={{
        x: [0, 130, 45, 190, 0],
        y: [0, -55, -18, -85, 0],
        rotate: [0, -6, 4, -3, 0],
      }}
      transition={{ duration, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' }}
    >
      <span className={`wing-l block size-4 -rotate-[24deg] rounded-full ${tone} opacity-90`} />
      <span className="mx-[1px] block h-4 w-[2px] rounded-full bg-foreground/60" />
      <span className={`wing-r block size-4 rotate-[24deg] rounded-full ${tone} opacity-90`} />
    </motion.div>
  )
}

export function AmbientBackground() {
  const reduce = useReducedMotion()
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* Drifting gradient blobs */}
      <div className="animate-drift absolute -left-40 -top-40 size-[34rem] rounded-full bg-primary/20 blur-3xl" />
      <div className="animate-drift-slow absolute -right-48 top-1/3 size-[30rem] rounded-full bg-amber-400/20 blur-3xl" />
      <div className="animate-drift absolute -bottom-56 left-1/3 size-[28rem] rounded-full bg-amber-300/10 blur-3xl" />
      <div className="animate-drift-slow absolute right-1/4 top-2/3 size-72 rounded-full bg-orange-300/10 blur-3xl" />

      {!reduce && (
        <>
          {/* Birds crossing the sky */}
          {BIRDS.map((bird, index) => (
            <motion.div
              key={index}
              className="absolute left-0 text-foreground/45"
              style={{ top: bird.top }}
              initial={{ x: -80 }}
              animate={{ x: '110vw' }}
              transition={{ duration: bird.duration, delay: bird.delay, repeat: Infinity, ease: 'linear' }}
            >
              <div className="animate-bob" style={{ animationDelay: `${bird.bobDelay}s` }}>
                <svg viewBox="0 0 24 12" width={bird.width} fill="none" className="block">
                  <path d="M1 7 Q6 1 12 7 Q18 1 23 7" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                </svg>
              </div>
            </motion.div>
          ))}

          {/* Wandering butterflies */}
          <div className="absolute bottom-[22%] left-[8%]">
            <Butterfly tone="bg-[#d97b4f]" duration={17} />
          </div>
          <div className="absolute bottom-[30%] right-[12%]">
            <Butterfly tone="bg-warning/100" duration={22} />
          </div>
        </>
      )}
    </div>
  )
}

// Fireflies for dark sections (deterministic pseudo-random spread, no SSR
// hydration mismatch: this tree is client-only via AppShell/page).
export function Fireflies({ count = 18 }: { count?: number }) {
  const reduce = useReducedMotion()
  if (reduce) return null
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className="animate-twinkle absolute rounded-full bg-[#ffd9a0]"
          style={{
            left: `${(i * 37 + 11) % 96}%`,
            top: `${(i * 53 + 7) % 92}%`,
            width: 4 + (i % 3) * 2,
            height: 4 + (i % 3) * 2,
            boxShadow: '0 0 10px 2px rgba(255, 190, 110, 0.55)',
            animationDelay: `${(i * 0.7) % 3.2}s`,
            animationDuration: `${2.6 + (i % 4) * 0.8}s`,
          }}
        />
      ))}
    </div>
  )
}
