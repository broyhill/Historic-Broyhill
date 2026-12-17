import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import { useNavigate } from 'react-router'
import { AlertTriangle, Check, FileText, Sparkles, UploadCloud } from 'lucide-react'
import { Button, GlassCard, Select, Switch, cn, toast, useCountUp } from '@/ui'
import {
  BASE_CONTACT_COUNT,
  DESTS,
  normalizeHeader,
  parseCsv,
  sampleCsv,
  statusNorm,
  validDate,
  validEmail,
  type DestKey,
} from './mocks'

const STEP_LABELS = ['File', 'Columns', 'Review', 'Import'] as const
type StepIdx = 0 | 1 | 2 | 3

type Mapping = Record<DestKey, number>
type Conf = Partial<Record<DestKey, number>>
type RowCheck = { vals: Record<DestKey, string>; warn: Partial<Record<DestKey, string>>; ok: boolean }

const emptyMap = (): Mapping => ({ name: -1, email: -1, phone: -1, company: -1, status: -1, created: -1 })

function guessPlan(head: string[]): { k: DestKey; i: number; score: number }[] {
  const used: Record<number, 1> = {}
  const plan: { k: DestKey; i: number; score: number }[] = []
  DESTS.forEach((d) => {
    let best = -1
    let score = 0
    head.forEach((h, i) => {
      if (used[i]) return
      const n = normalizeHeader(h)
      let sc = 0
      d.alias.forEach((a) => {
        if (n === a) sc = Math.max(sc, 98)
        else if (n.indexOf(a) >= 0 || a.indexOf(n) >= 0) sc = Math.max(sc, 94 - Math.min(8, Math.abs(n.length - a.length)))
      })
      if (sc > score) {
        score = sc
        best = i
      }
    })
    if (best >= 0) {
      used[best] = 1
      plan.push({ k: d.k, i: best, score })
    }
  })
  return plan
}

/** CSV import in 4 steps — File, Columns, Review, Import. */
export default function ImportPage() {
  const nav = useNavigate()
  const [step, setStep] = useState<StepIdx>(0)
  const [maxReached, setMaxReached] = useState<StepIdx>(0)
  const [fileName, setFileName] = useState('')
  const [head, setHead] = useState<string[]>([])
  const [rows, setRows] = useState<string[][]>([])
  const [map, setMap] = useState<Mapping>(emptyMap())
  const [conf, setConf] = useState<Conf>({})
  const [guessing, setGuessing] = useState(false)
  const [skipWarn, setSkipWarn] = useState(true)
  const [drag, setDrag] = useState(false)

  const [running, setRunning] = useState(false)
  const [progress, setProgress] = useState(0)
  const [done, setDone] = useState(false)
  const [added, setAdded] = useState(0)
  const timeouts = useRef<number[]>([])

  const goStep = useCallback((i: StepIdx) => {
    setStep(i)
    setMaxReached((m) => (i > m ? i : m))
  }, [])

  useEffect(() => () => {
    timeouts.current.forEach((t) => window.clearTimeout(t))
  }, [])

  const runGuess = useCallback((currentHead: string[]) => {
    const plan = guessPlan(currentHead)
    timeouts.current.forEach((t) => window.clearTimeout(t))
    timeouts.current = []
    setMap(emptyMap())
    setConf({})
    setGuessing(true)
    if (!plan.length) {
      setGuessing(false)
      return
    }
    plan.forEach((p, k) => {
      timeouts.current.push(
        window.setTimeout(() => {
          setMap((prev) => ({ ...prev, [p.k]: p.i }))
          setConf((prev) => ({ ...prev, [p.k]: p.score }))
          if (k === plan.length - 1) {
            timeouts.current.push(window.setTimeout(() => setGuessing(false), 300))
          }
        }, 320 * (k + 1)),
      )
    })
  }, [])

  const loadCsv = useCallback(
    (text: string, name: string) => {
      const all = parseCsv(text)
      if (all.length < 2) {
        toast('The file needs a header and at least one row')
        return
      }
      const h = all[0].map((x) => x.trim())
      const r = all.slice(1, 1001).map((row) => h.map((_, i) => (row[i] || '').trim()))
      setFileName(name)
      setHead(h)
      setRows(r)
      setMap(emptyMap())
      setConf({})
      setGuessing(false)
      setDone(false)
      setRunning(false)
      setAdded(0)
      setProgress(0)
      setDrag(false)
      goStep(1)
      // guess after short delay (so the step transition has settled)
      timeouts.current.push(window.setTimeout(() => runGuess(h), 500))
    },
    [goStep, runGuess],
  )

  const readFile = (file?: File | null) => {
    if (!file) return
    if (!/\.csv$/i.test(file.name) && file.type !== 'text/csv') {
      setDrag(false)
      toast('Upload a .csv file')
      return
    }
    const fr = new FileReader()
    fr.onload = () => loadCsv(String(fr.result || ''), file.name)
    fr.readAsText(file)
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setDrag(false)
    readFile(e.dataTransfer.files?.[0])
  }

  const onFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    readFile(e.target.files?.[0])
    e.currentTarget.value = ''
  }

  const setMapKey = (k: DestKey, i: number) => {
    setMap((prev) => {
      const next: Mapping = { ...prev }
      // clear any destination that was using this column
      ;(Object.keys(next) as DestKey[]).forEach((key) => {
        if (i >= 0 && next[key] === i && key !== k) next[key] = -1
      })
      next[k] = i
      return next
    })
    setConf((prev) => {
      const next: Conf = { ...prev }
      if (i >= 0) next[k] = 100
      else delete next[k]
      return next
    })
  }

  const checkRow = useCallback(
    (r: string[]): RowCheck => {
      const vals = {} as Record<DestKey, string>
      const warn: Partial<Record<DestKey, string>> = {}
      DESTS.forEach((d) => {
        vals[d.k] = map[d.k] >= 0 ? r[map[d.k]] ?? '' : ''
      })
      if (!vals.name) warn.name = 'Empty name'
      if (!validEmail(vals.email)) warn.email = 'Invalid email'
      if (map.status >= 0 && vals.status && !statusNorm(vals.status)) warn.status = 'Unknown status'
      if (map.created >= 0 && vals.created && !validDate(vals.created)) warn.created = 'Invalid date'
      return { vals, warn, ok: Object.keys(warn).length === 0 }
    },
    [map],
  )

  const checked = useMemo<RowCheck[]>(() => (step >= 2 ? rows.map(checkRow) : []), [rows, checkRow, step])
  const okN = checked.filter((c) => c.ok).length
  const warnN = checked.length - okN
  const toImport = skipWarn ? okN : checked.length
  const mappedN = DESTS.filter((d) => map[d.k] >= 0).length
  const missReq = DESTS.filter((d) => d.req && map[d.k] < 0).map((d) => d.label)
  const usedSrc = useMemo(() => {
    const u: Record<number, 1> = {}
    DESTS.forEach((d) => {
      if (map[d.k] >= 0) u[map[d.k]] = 1
    })
    return u
  }, [map])

  const reset = () => {
    timeouts.current.forEach((t) => window.clearTimeout(t))
    timeouts.current = []
    setFileName('')
    setHead([])
    setRows([])
    setMap(emptyMap())
    setConf({})
    setGuessing(false)
    setDone(false)
    setRunning(false)
    setAdded(0)
    setProgress(0)
    setStep(0)
    setMaxReached(0)
  }

  const doImport = () => {
    const take = checked.filter((c) => c.ok || !skipWarn)
    const n = take.length
    setStep(3)
    setMaxReached(3)
    setRunning(true)
    setDone(false)
    setProgress(0)
    let p = 0
    const id = window.setInterval(() => {
      p = Math.min(1, p + 0.03)
      setProgress(p)
      if (p >= 1) {
        window.clearInterval(id)
        setRunning(false)
        setDone(true)
        setAdded(n)
        toast(`${n} contacts imported`)
      }
    }, 45)
    timeouts.current.push(id as unknown as number)
  }

  const nCols = head.length || 7
  const mapMsg =
    `${mappedN} of 6 fields linked` +
    (missReq.length ? ' · still to link: ' + missReq.join(', ') : ' · ready to review')

  const destCount = useCountUp(done ? BASE_CONTACT_COUNT + added : BASE_CONTACT_COUNT, done ? 1200 : 0)

  return (
    <>
      <header className="stagger flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-medium tracking-widest text-fg-3 uppercase">Import data</p>
          <h1 className="my-1 text-2xl font-medium tracking-tight sm:text-[32px]">Import contacts</h1>
          <p className="max-w-xl text-[13.5px] text-fg-2">
            Link each column of your file to the right field and review before importing.
          </p>
        </div>
        <StepPills step={step} max={maxReached} onPick={(i) => goStep(i)} running={running} />
      </header>

      <GlassCard className="z-[4]">
        {step === 0 && (
          <div className="animate-rise grid gap-4 md:grid-cols-[1fr_280px]">
            <label
              onDragOver={(e) => {
                e.preventDefault()
                setDrag(true)
              }}
              onDragLeave={() => setDrag(false)}
              onDrop={onDrop}
              className={cn(
                'flex min-h-[220px] cursor-pointer flex-col items-center justify-center gap-2 rounded-[18px] border border-dashed border-out bg-g2 px-6 py-8 text-center transition-colors hover:bg-g3',
                drag && 'border-accent bg-soft',
              )}
            >
              <input type="file" accept=".csv,text/csv" onChange={onFileChange} className="sr-only" />
              <span className="grid size-14 place-items-center rounded-[18px] bg-soft text-ink">
                <UploadCloud className="size-6" aria-hidden />
              </span>
              <b className="text-[15px] font-medium">Drop your CSV file here</b>
              <span className="text-xs text-fg-3">or click to choose · comma or semicolon separated</span>
            </label>
            <div className="flex flex-col gap-2 rounded-[18px] border border-line bg-g2 p-4">
              <span className="text-[10.5px] font-medium tracking-widest text-fg-3 uppercase">Sample file</span>
              <Button
                className="justify-start"
                icon={<FileText className="size-4" />}
                onClick={() => loadCsv(sampleCsv(), 'contacts_sample.csv')}
              >
                contacts_sample.csv
              </Button>
              <span className="text-xs text-fg-3">24 rows · 7 columns · 3 rows with issues so you can try the review step.</span>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="animate-rise flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-[13.5px]">
                <FileText className="size-4 text-fg-3" aria-hidden />
                <b className="font-medium">{fileName}</b>
                <span className="text-xs text-fg-3">· {rows.length} rows · {nCols} columns</span>
              </span>
              <button type="button" className="text-xs text-ink underline-offset-2 hover:underline" onClick={reset}>
                Replace file
              </button>
            </div>

            <div className="-mx-4 overflow-x-auto px-4 pb-1 sm:-mx-[18px] sm:px-[18px]">
              <div className="flex min-w-[780px] flex-col gap-3">
                <SourcesRow
                  head={head}
                  sample={rows[0] ?? []}
                  used={usedSrc}
                  guessing={guessing}
                  cols={nCols}
                />
                <CablesSvg map={map} conf={conf} nCols={nCols} />
                <DestsRow
                  map={map}
                  head={head}
                  sample={rows[0] ?? []}
                  onChange={(k, i) => setMapKey(k, i)}
                />
                <div className="flex flex-col gap-1">
                  {rows.slice(0, 5).map((r, ri) => (
                    <div key={ri} className="grid grid-cols-6 gap-1">
                      {DESTS.map((d) => {
                        const i = map[d.k]
                        return (
                          <span
                            key={d.k}
                            className={cn(
                              'truncate rounded-[9px] border border-line bg-g2 px-2 py-1.5 text-[11.5px] text-fg-2',
                              i < 0 && 'opacity-40',
                            )}
                          >
                            {i >= 0 ? r[i] || '—' : ''}
                          </span>
                        )
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-[12.5px] text-fg-2">
                {guessing ? (
                  <>
                    <TypingDots />
                    Matching similar names…
                  </>
                ) : (
                  mapMsg
                )}
              </span>
              <div className="flex gap-2">
                <Button icon={<Sparkles className="size-4" />} onClick={() => runGuess(head)}>
                  Auto-match
                </Button>
                <Button
                  variant="primary"
                  disabled={missReq.length > 0 || guessing}
                  onClick={() => goStep(2)}
                >
                  Review →
                </Button>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="animate-rise flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-soft px-2.5 text-[11.5px] font-medium text-ink">
                  <Check className="size-3.5" aria-hidden /> {okN} ready
                </span>
                {warnN > 0 && (
                  <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-warn/15 px-2.5 text-[11.5px] font-medium text-warn">
                    <AlertTriangle className="size-3.5" aria-hidden /> {warnN} with warnings
                  </span>
                )}
              </div>
              <label className="flex items-center gap-2 text-[13px] text-fg-2">
                Skip rows with warnings
                <Switch checked={skipWarn} onCheckedChange={setSkipWarn} label="Skip rows with warnings" />
              </label>
            </div>

            <div className="-mx-4 overflow-x-auto px-4 sm:-mx-[18px] sm:px-[18px]">
              <div className="min-w-[780px] flex-col gap-1">
                <div className="grid grid-cols-[28px_repeat(6,minmax(0,1fr))] gap-1 pb-1">
                  <span />
                  {DESTS.map((d) => (
                    <span key={d.k} className="px-2 text-[11px] text-fg-3">
                      {d.label}
                    </span>
                  ))}
                </div>
                {checked.map((c, ri) => (
                  <div
                    key={ri}
                    className={cn(
                      'grid grid-cols-[28px_repeat(6,minmax(0,1fr))] gap-1 py-1',
                      !c.ok && skipWarn && 'opacity-45',
                    )}
                    title={Object.values(c.warn).join(' · ')}
                  >
                    <span
                      className={cn(
                        'grid size-5 place-items-center rounded-full text-[10px] font-semibold',
                        c.ok ? 'bg-soft text-ink' : 'bg-warn/15 text-warn',
                      )}
                      aria-hidden
                    >
                      {c.ok ? <Check className="size-3" strokeWidth={3} /> : '!'}
                    </span>
                    {DESTS.map((d) => (
                      <span
                        key={d.k}
                        title={c.warn[d.k] || ''}
                        className={cn(
                          'truncate rounded-[9px] border bg-g2 px-2 py-1.5 text-[11.5px]',
                          c.warn[d.k] ? 'border-warn/50 bg-warn/10 text-warn' : 'border-line text-fg-2',
                        )}
                      >
                        {c.vals[d.k] || '—'}
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-fg-3">
                {warnN
                  ? skipWarn
                    ? `${warnN} row(s) with warnings will be skipped. Hover to see why.`
                    : 'Rows with warnings will be imported as they are.'
                  : 'Your file looks good.'}
              </span>
              <div className="flex gap-2">
                <Button onClick={() => goStep(1)}>← Columns</Button>
                <Button variant="primary" onClick={doImport}>
                  Import {toImport} rows →
                </Button>
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="animate-rise flex min-h-[320px] flex-col items-center justify-center gap-3 text-center">
            {running && (
              <>
                <svg viewBox="0 0 80 80" className="size-20 animate-spin" aria-hidden>
                  <circle cx="40" cy="40" r="34" fill="none" strokeWidth="5" className="stroke-g3" />
                  <circle cx="40" cy="40" r="34" fill="none" strokeWidth="5" strokeLinecap="round" strokeDasharray="60 214" className="stroke-accent" />
                </svg>
                <h3 className="text-[18px] font-medium">Importing {toImport} rows…</h3>
                <div className="h-1.5 w-[220px] overflow-hidden rounded-full bg-g3">
                  <i
                    className="block h-full rounded-full bg-accent transition-[width] duration-200"
                    style={{ width: `${Math.round(progress * 100)}%` }}
                  />
                </div>
                <span className="text-xs text-fg-3">
                  {Math.round(progress * toImport)} of {toImport}
                </span>
              </>
            )}
            {done && (
              <>
                <span className="grid size-[76px] place-items-center rounded-full bg-accent text-accent-fg shadow-[0_0_0_10px_var(--soft)] [animation:ring-in_.55s_var(--ease-spring)_both]">
                  <svg viewBox="0 0 24 24" className="size-[34px]" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" aria-hidden>
                    <path d="m5 12.5 4.5 4.5L19 7.5" className="[stroke-dasharray:40] [animation:draw_.5s_.3s_both]" />
                  </svg>
                </span>
                <h3 className="mt-2 text-[20px] font-medium">Done! {added} contacts imported.</h3>
                <p className="max-w-md text-[13.5px] text-fg-2">
                  Every record is now in your base.
                </p>
                <div className="mt-2 flex gap-2">
                  <Button onClick={reset}>Import another file</Button>
                  <Button variant="primary" onClick={() => nav('/contacts')}>
                    View contacts →
                  </Button>
                </div>
              </>
            )}
          </div>
        )}
      </GlassCard>

      <GlassCard className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-[13px] bg-soft text-ink">
          <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden>
            <ellipse cx="12" cy="6" rx="7" ry="3" />
            <path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3" />
          </svg>
        </span>
        <div className="min-w-0 flex-1">
          <b className="block text-[13.5px] font-medium">Contacts</b>
          <span className="text-xs text-fg-3">Destination table</span>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-medium tabular-nums">{Math.round(destCount)}</span>
          <span className="text-xs text-fg-3">contacts</span>
          {done && added > 0 && (
            <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-medium text-accent-fg animate-pop-in">
              +{added}
            </span>
          )}
        </div>
      </GlassCard>
    </>
  )
}

function StepPills({ step, max, onPick, running }: { step: StepIdx; max: StepIdx; onPick: (i: StepIdx) => void; running: boolean }) {
  return (
    <nav aria-label="Import steps" className="flex flex-wrap gap-1.5">
      {STEP_LABELS.map((label, i) => {
        const idx = i as StepIdx
        const done = idx < step
        const cur = idx === step
        const clickable = idx <= max && !running && idx !== step
        return (
          <button
            key={label}
            type="button"
            disabled={!clickable}
            onClick={() => clickable && onPick(idx)}
            aria-current={cur ? 'step' : undefined}
            className={cn(
              'inline-flex h-9 items-center gap-2 rounded-full border px-3 text-[12.5px] transition-colors',
              cur
                ? 'border-accent bg-accent text-accent-fg'
                : done
                  ? 'border-line bg-soft text-ink'
                  : 'border-line bg-g2 text-fg-3',
              clickable && 'hover:bg-g3',
            )}
          >
            <span
              className={cn(
                'grid size-5 place-items-center rounded-full border text-[10.5px] font-semibold',
                cur ? 'border-accent-fg/60' : done ? 'border-transparent bg-ink text-bg' : 'border-out',
              )}
              aria-hidden
            >
              {done ? <Check className="size-3" strokeWidth={3} /> : i + 1}
            </span>
            {label}
          </button>
        )
      })}
    </nav>
  )
}

function SourcesRow({
  head,
  sample,
  used,
  guessing,
  cols,
}: {
  head: string[]
  sample: string[]
  used: Record<number, 1>
  guessing: boolean
  cols: number
}) {
  return (
    <div
      className="grid gap-1"
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
    >
      {head.map((h, i) => {
        const off = !used[i] && !guessing
        return (
          <div
            key={i}
            className={cn(
              'relative rounded-[9px] border bg-g2 px-2 py-2 text-[11.5px] animate-rise',
              off ? 'border-dashed border-out opacity-55' : 'border-line',
            )}
            style={{ animationDelay: `${i * 50}ms` }}
          >
            {off && (
              <span className="absolute -top-2 right-2 rounded-full bg-g3 px-1.5 py-0.5 text-[9.5px] text-fg-3">
                not imported
              </span>
            )}
            <b className="block truncate text-[12px] font-medium">{h}</b>
            <span className="block truncate text-fg-3">{sample[i] || '—'}</span>
          </div>
        )
      })}
    </div>
  )
}

function CablesSvg({ map, conf, nCols }: { map: Mapping; conf: Conf; nCols: number }) {
  const cables = DESTS.map((d, j) => {
    const i = map[d.k]
    if (i < 0) return null
    const xs = ((i + 0.5) / nCols) * 1000
    const xd = ((j + 0.5) / 6) * 1000
    const dStr = `M ${xs.toFixed(1)} 2 C ${xs.toFixed(1)} 44, ${xd.toFixed(1)} 36, ${xd.toFixed(1)} 76`
    const xPct = ((j + 0.5) / 6) * 100
    return { k: d.k as string, d: dStr, xPct, conf: conf[d.k] ?? 100 }
  }).filter((c): c is { k: string; d: string; xPct: number; conf: number } => Boolean(c))
  return (
    <div className="relative h-[86px]">
      <svg
        viewBox="0 0 1000 78"
        preserveAspectRatio="none"
        className="absolute inset-x-0 top-0 h-[78px] w-full"
        aria-hidden
      >
        {cables.map((c) => (
          <g key={c.k}>
            <path d={c.d} stroke="var(--line)" strokeWidth={2} fill="none" vectorEffect="non-scaling-stroke" />
            <path
              d={c.d}
              stroke="var(--ac)"
              strokeWidth={2}
              fill="none"
              vectorEffect="non-scaling-stroke"
              strokeDasharray="200"
              strokeDashoffset="0"
              className="[stroke-dasharray:200] [animation:draw_.7s_var(--ease-out-expo)_both]"
            />
          </g>
        ))}
      </svg>
      {cables.map((c) => (
        <span
          key={c.k}
          className="absolute top-[72px] -translate-x-1/2 rounded-full border border-line bg-pop px-1.5 py-0.5 text-[10px] font-medium text-fg-2"
          style={{ left: `${c.xPct}%` }}
        >
          {c.conf}%
        </span>
      ))}
    </div>
  )
}

function DestsRow({
  map,
  head,
  sample,
  onChange,
}: {
  map: Mapping
  head: string[]
  sample: string[]
  onChange: (k: DestKey, i: number) => void
}) {
  return (
    <div className="grid grid-cols-6 gap-1">
      {DESTS.map((d) => {
        const on = map[d.k] >= 0
        const options = [
          { value: '-1', label: "— Don't import", description: 'Leave the field empty' },
          ...head.map((h, i) => ({ value: String(i), label: h, description: 'e.g. ' + (sample[i] || '—') })),
        ]
        return (
          <div
            key={d.k}
            className={cn(
              'flex min-w-0 flex-col gap-1 rounded-[10px] border bg-g2 p-2',
              on ? 'border-accent' : 'border-line',
            )}
          >
            <div className="flex items-baseline justify-between gap-1">
              <b className="truncate text-[11.5px] font-medium">{d.label}</b>
              <span className="text-[10px] text-fg-3">{d.req ? 'required' : 'optional'}</span>
            </div>
            <Select
              size="sm"
              searchable
              searchPlaceholder="Search column…"
              aria-label={`Column for ${d.label}`}
              placeholder="Choose column"
              value={String(map[d.k])}
              onChange={(v) => onChange(d.k, Number(v))}
              options={options}
              renderValue={(sel) => (sel[0]?.value && sel[0].value !== '-1' ? `← ${sel[0].label}` : sel[0]?.value === '-1' ? "Don't import" : null)}
            />
          </div>
        )
      })}
    </div>
  )
}

function TypingDots() {
  return (
    <span aria-hidden className="inline-flex items-center gap-0.5">
      {[0, 1, 2].map((i) => (
        <i
          key={i}
          className="inline-block size-1 rounded-full bg-fg-3 [animation:pulse-dot_1s_infinite]"
          style={{ animationDelay: `${i * 0.15}s` }}
        />
      ))}
    </span>
  )
}
