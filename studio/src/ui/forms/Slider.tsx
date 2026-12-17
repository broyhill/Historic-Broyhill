export function Slider({
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  label,
}: {
  value: number
  onChange: (v: number) => void
  min?: number
  max?: number
  step?: number
  label: string
}) {
  const pct = ((value - min) / (max - min)) * 100
  return (
    <div className="relative h-7">
      <div className="absolute inset-x-0 top-3 h-1 rounded bg-g3" />
      <div className="absolute top-3 left-0 h-1 rounded bg-accent" style={{ width: `${pct}%` }} />
      <div className="pointer-events-none absolute top-1 -ml-2.5 size-5 rounded-full bg-white shadow-[0_2px_8px_rgb(0_0_0/.35)]" style={{ left: `${pct}%` }} />
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        onChange={(e) => onChange(Number(e.target.value))}
        className="absolute inset-0 m-0 w-full cursor-pointer opacity-0"
      />
    </div>
  )
}
