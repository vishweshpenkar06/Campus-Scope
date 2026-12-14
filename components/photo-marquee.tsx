import Image from 'next/image'

// Auto-scrolling strip of verified campus photos (public/colleges, Wikimedia
// Commons — see docs/photo-credits.md). Pure CSS marquee: duplicated track,
// translateX(-50%) loop, pauses on hover, frozen under reduced-motion by the
// global CSS kill-switch in globals.css.
const PHOTOS = [
  '01002', '02020', '03012', '03135', '03139', '03182', '03190', '03204',
  '06007', '06177', '06250', '06271', '06273', '06274', '06276', '16006',
]

export function PhotoMarquee() {
  const track = [...PHOTOS, ...PHOTOS]
  return (
    <section aria-label="Maharashtra campuses" className="overflow-hidden border-b border-foreground/10 py-8">
      <p className="eyebrow px-5 text-center lg:px-8">Real campuses, real cutoffs</p>
      <div className="relative mt-5 [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)]">
        <div className="animate-marquee flex w-max gap-4 pr-4">
          {track.map((code, index) => (
            <div
              key={`${code}-${index}`}
              className="group relative h-44 w-72 shrink-0 overflow-hidden rounded-xl border border-foreground/10"
            >
              <Image
                src={`/colleges/${code}.jpg`}
                alt=""
                fill
                sizes="288px"
                className="object-cover transition duration-500 group-hover:scale-105"
              />
              <span className="absolute bottom-2 left-2 rounded bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-white/90">
                DTE {code}
              </span>
            </div>
          ))}
        </div>
      </div>
      <p className="mt-3 px-5 text-center text-[11px] text-muted-foreground lg:px-8">
        Campus photos via Wikimedia Commons — credits in the project docs.
      </p>
    </section>
  )
}
