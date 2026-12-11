// Decorative floating cartoon clouds background
export function Clouds() {
  const clouds = [
    { top: '6%', size: 90, dur: '38s', delay: '0s', o: 0.85 },
    { top: '16%', size: 60, dur: '50s', delay: '-12s', o: 0.6 },
    { top: '34%', size: 110, dur: '44s', delay: '-25s', o: 0.7 },
    { top: '56%', size: 70, dur: '60s', delay: '-8s', o: 0.5 },
    { top: '74%', size: 95, dur: '48s', delay: '-30s', o: 0.65 },
  ];
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {clouds.map((c, i) => (
        <div
          key={i}
          className="absolute animate-[floatX_linear_infinite]"
          style={{
            top: c.top,
            left: '-25%',
            width: c.size,
            height: c.size * 0.4,
            opacity: c.o,
            animation: `floatX ${c.dur} linear infinite`,
            animationDelay: c.delay,
          }}
        >
          <div className="relative h-full w-full rounded-full bg-white">
            <div className="absolute -top-1/2 left-1/4 h-[150%] w-1/3 rounded-full bg-white" />
            <div className="absolute -top-1/3 left-3/5 h-[130%] w-1/4 rounded-full bg-white" />
          </div>
        </div>
      ))}
    </div>
  );
}
