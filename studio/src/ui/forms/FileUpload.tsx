import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from 'react';
import './FileUpload.css';

export type FileUploadPhase =
  | 'idle' // waiting
  | 'hover' // file over the area
  | 'drop' // dropped: the file enters the bump
  | 'up' // uploading: the file follows the progress
  | 'fill' // 100%: the fill comes in from the right
  | 'ok1' // icon moves to the center
  | 'ok2' // check drawn
  | 'done' // shrunken pill: "Uploaded"
  | 'error';

type CardState = 'hide' | 'away' | 'near' | 'over' | 'in' | 'trav' | 'out';
type Kind = 'pdf' | 'img' | 'xls' | 'doc' | 'gen';

export interface FileUploadLabels {
  idle: string;
  hover: string;
  done: string;
  error: string;
  inputAria: string;
  uploading: (fileName: string, percent: number) => string;
  finishing: string;
  uploaded: (fileName: string) => string;
}

const defaultLabels: FileUploadLabels = {
  idle: 'Drag a file',
  hover: 'Drop to upload',
  done: 'Uploaded',
  error: 'Upload failed',
  inputAria: 'Upload file: drag or click to choose',
  uploading: (name, percent) => `Uploading ${name}, ${percent}%`,
  finishing: 'Finishing the upload',
  uploaded: (name) => `File ${name} uploaded`,
};

export interface FileUploadHandle {
  /** Goes back to the initial state and cancels a running upload. */
  reset: () => void;
  /** Starts uploading a File (e.g. coming from another button). */
  start: (file: File) => void;
  /** Plays the demo animation with a mock file. */
  playDemo: (fileName?: string) => void;
}

export interface FileUploadProps {
  /**
   * Does the real upload. Call `onProgress(0..100)` as it moves forward and
   * resolve the Promise when done (reject it to show the error).
   * When omitted, the progress is simulated.
   */
  onUpload?: (
    file: File,
    onProgress: (percent: number) => void,
    signal: AbortSignal,
  ) => Promise<void>;
  /** Called when the upload finishes successfully. */
  onDone?: (file: File) => void;
  /** Called when `onUpload` rejects. */
  onError?: (error: unknown, file: File) => void;
  /** Called when the file does not match `accept`. */
  onReject?: (file: File) => void;
  /** Same format as the input's `accept` attribute (e.g. ".pdf,image/*"). */
  accept?: string;
  disabled?: boolean;
  labels?: Partial<FileUploadLabels>;
  /** Draws a box with a background around it (showcase/docs). */
  stage?: boolean;
  className?: string;
}

/* ------------------------------------------------------------------ */

function kindOf(name: string): { kind: Kind; ext: string } {
  const i = name.lastIndexOf('.');
  const ext = i > 0 ? name.slice(i + 1).slice(0, 4).toUpperCase() : 'FILE';
  const e = ext.toLowerCase();
  const kind: Kind =
    e === 'pdf'
      ? 'pdf'
      : /^(png|jpe?g|gif|webp|svg)$/.test(e)
        ? 'img'
        : /^(xlsx?|csv)$/.test(e)
          ? 'xls'
          : /^(docx?|txt)$/.test(e)
            ? 'doc'
            : 'gen';
  return { kind, ext };
}

function matchesAccept(file: File, accept?: string): boolean {
  if (!accept) return true;
  const rules = accept
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (!rules.length) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return rules.some((r) =>
    r.startsWith('.') ? name.endsWith(r) : r.endsWith('/*') ? type.startsWith(r.slice(0, -1)) : type === r,
  );
}

function simulateUpload(onProgress: (p: number) => void, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    let p = 0;
    const id = window.setInterval(() => {
      p = Math.min(100, p + 1.5 + Math.random() * 6.5);
      onProgress(p);
      if (p >= 100) {
        window.clearInterval(id);
        resolve();
      }
    }, 100);
    signal.addEventListener(
      'abort',
      () => {
        window.clearInterval(id);
        reject(new DOMException('Upload canceled', 'AbortError'));
      },
      { once: true },
    );
  });
}

/* ------------------------------------------------------------------ */

export const FileUpload = forwardRef<FileUploadHandle, FileUploadProps>(function FileUpload(
  { onUpload, onDone, onError, onReject, accept, disabled = false, labels, stage = false, className },
  ref,
) {
  const L = useMemo(() => ({ ...defaultLabels, ...labels }), [labels]);
  const gid = 'fugoo' + useId().replace(/[^a-zA-Z0-9_-]/g, '');

  const rootRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<FileUploadPhase>('idle');
  const [card, setCard] = useState<CardState>('hide');
  const [fname, setFname] = useState('');
  const [pct, setPct] = useState(0);

  const phaseRef = useRef<FileUploadPhase>('idle');
  const prevRef = useRef<FileUploadPhase>('idle');
  const runRef = useRef(0);
  const timers = useRef<number[]>([]);
  const raf = useRef(0);
  const abort = useRef<AbortController | null>(null);
  const target = useRef(0);
  const shown = useRef(0);
  const lastPct = useRef(0);

  // always the latest props, without recreating the callbacks
  const cb = useRef({ onUpload, onDone, onError, onReject, accept });
  useEffect(() => {
    cb.current = { onUpload, onDone, onError, onReject, accept };
  });

  const go = useCallback((p: FileUploadPhase) => {
    phaseRef.current = p;
    // Outside "uploading", CSS decides the progress (0 or 1) through data-phase. When finishing, keep the
    // inline 1: data-phase only changes on the next render, and without it the file jumps back for a frame.
    if (p === 'idle' || p === 'hover' || p === 'drop' || p === 'error') rootRef.current?.style.removeProperty('--fu-p');
    setPhase(p);
  }, []);

  const later = useCallback((ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);

  const cancel = useCallback(() => {
    runRef.current += 1;
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    cancelAnimationFrame(raf.current);
    abort.current?.abort();
    abort.current = null;
  }, []);

  const paint = useCallback((s: number) => {
    rootRef.current?.style.setProperty('--fu-p', s.toFixed(4));
    const ip = Math.round(s * 100);
    if (ip !== lastPct.current) {
      lastPct.current = ip;
      setPct(ip);
    }
  }, []);

  const finish = useCallback(
    (runId: number) => {
      go('fill');
      setCard('out');
      later(650, () => runId === runRef.current && go('ok1'));
      later(1150, () => {
        if (runId !== runRef.current) return;
        go('ok2');
        setCard('hide');
      });
      later(1700, () => runId === runRef.current && go('done'));
    },
    [go, later],
  );

  // smooths the progress (which may jump) at 60 fps, without re-rendering every frame
  const runLoop = useCallback(
    (runId: number) => {
      let last = performance.now();
      const step = (now: number) => {
        if (runId !== runRef.current) return;
        const dt = Math.min(64, now - last);
        last = now;
        const t = target.current;
        let s = shown.current;
        s += (t - s) * (1 - Math.exp(-dt / 120));
        if (t - s < 0.0015) s = t;
        shown.current = s;
        paint(s);
        if (s >= 1) {
          finish(runId);
          return;
        }
        raf.current = requestAnimationFrame(step);
      };
      raf.current = requestAnimationFrame(step);
    },
    [finish, paint],
  );

  const fail = useCallback(
    (err: unknown, file: File | null) => {
      cancel();
      setCard('hide');
      go('error');
      if (file) cb.current.onError?.(err, file);
    },
    [cancel, go],
  );

  const resetValues = useCallback(() => {
    target.current = 0;
    shown.current = 0;
    lastPct.current = 0;
    setPct(0);
  }, []);

  // `real` = an actual File (calls onUpload); otherwise it simulates (demo)
  const begin = useCallback(
    (file: { name: string }, real: boolean) => {
      cancel();
      const runId = runRef.current;
      const f = real ? (file as File) : null;
      resetValues();
      setFname(file.name);
      go('drop');
      setCard('in');
      later(500, () => {
        if (runId !== runRef.current) return;
        go('up');
        setCard('trav');
        paint(0);
        runLoop(runId);
        const ac = new AbortController();
        abort.current = ac;
        const onProgress = (p: number) => {
          target.current = Math.max(target.current, Math.min(0.99, p / 100));
        };
        const upload = cb.current.onUpload;
        const job = f && upload ? upload(f, onProgress, ac.signal) : simulateUpload(onProgress, ac.signal);
        job.then(
          () => {
            if (runId !== runRef.current) return;
            target.current = 1;
            if (f) cb.current.onDone?.(f);
          },
          (err) => {
            if (runId !== runRef.current || ac.signal.aborted) return;
            fail(err, f);
          },
        );
      });
    },
    [cancel, fail, go, later, paint, resetValues, runLoop],
  );

  const reset = useCallback(() => {
    cancel();
    resetValues();
    setCard('hide');
    go('idle');
  }, [cancel, go, resetValues]);

  const playDemo = useCallback(
    (name = 'Q3-report.pdf') => {
      cancel();
      const runId = runRef.current;
      resetValues();
      setFname(name);
      setCard('hide');
      go('idle');
      const at = (ms: number, fn: () => void) => later(ms, () => runId === runRef.current && fn());
      at(60, () => setCard('away'));
      at(700, () => setCard('near'));
      at(1350, () => {
        setCard('over');
        go('hover');
      });
      at(2050, () => {
        setCard('near');
        go('idle');
      });
      at(2650, () => {
        setCard('over');
        go('hover');
      });
      at(3350, () => begin({ name }, false));
    },
    [begin, cancel, go, later, resetValues],
  );

  useImperativeHandle(
    ref,
    () => ({
      reset,
      playDemo,
      start: (file: File) => {
        if (matchesAccept(file, cb.current.accept)) begin(file, true);
        else cb.current.onReject?.(file);
      },
    }),
    [begin, playDemo, reset],
  );

  useEffect(() => cancel, [cancel]);

  /* ---------- drag and drop ---------- */
  const ready = phase === 'idle' || phase === 'hover' || phase === 'done' || phase === 'error';
  const lock = disabled || !ready;

  const leaveHover = () => {
    if (phaseRef.current === 'hover') go(prevRef.current === 'hover' ? 'idle' : prevRef.current);
  };
  const onDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault(); // without this the browser would open the file in the tab
    e.dataTransfer.dropEffect = lock ? 'none' : 'copy';
  };
  const onDragEnter = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (lock) return;
    const p = phaseRef.current;
    if (p === 'idle' || p === 'done' || p === 'error') {
      prevRef.current = p;
      go('hover');
    }
  };
  const onDragLeave = (e: DragEvent<HTMLDivElement>) => {
    const next = e.relatedTarget as Node | null;
    if (next && e.currentTarget.contains(next)) return; // only moved to a child
    leaveHover();
  };
  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (lock) return;
    const file = e.dataTransfer.files?.[0];
    if (!file) return leaveHover();
    if (!matchesAccept(file, accept)) {
      leaveHover();
      return onReject?.(file);
    }
    begin(file, true);
  };
  const onPick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!matchesAccept(file, accept)) return onReject?.(file);
    begin(file, true);
  };

  /* ---------- derived values ---------- */
  const { kind, ext } = kindOf(fname || 'file.pdf');
  const bucket = Math.min(100, Math.floor(pct / 25) * 25);
  const live =
    phase === 'hover'
      ? L.hover
      : phase === 'drop' || phase === 'up'
        ? L.uploading(fname, bucket)
        : phase === 'fill' || phase === 'ok1' || phase === 'ok2'
          ? L.finishing
          : phase === 'done'
            ? L.uploaded(fname)
            : phase === 'error'
              ? L.error
              : '';
  const pctCls = pct >= 100 ? 'ok' : pct >= 60 ? 'warm' : '';

  return (
    <div
      ref={rootRef}
      className={['fu', stage ? 'fu--stage' : '', className ?? ''].filter(Boolean).join(' ')}
      data-phase={phase}
      data-kind={kind}
      onDragOver={onDragOver}
      onDragEnter={onDragEnter}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      <p className="fu-live" role="status" aria-live="polite">
        {live}
      </p>
      <div className="fu-anchor">
        {/* file: flies in the demo and then follows the progress */}
        <span className={`fu-card c-${card}`} aria-hidden="true">
          <span className="fu-card-in">
            <i className="ln" />
            <i className="ln s" />
            <i className="ln" />
            <b className="fu-ext">{ext}</b>
          </span>
          <svg className="fu-cur" viewBox="0 0 16 16">
            <path d="M2 1.5 12.8 7l-4.6 1.5L6 13.4z" />
          </svg>
        </span>

        <div className={`fu-pill ph-${phase}`}>
          {/* silhouette: pill + bump, merged by the gooey filter */}
          <svg className="fu-sil" viewBox="-40 -28 332 108" aria-hidden="true">
            <defs>
              <filter id={gid} x="-15%" y="-40%" width="130%" height="180%" colorInterpolationFilters="sRGB">
                <feGaussianBlur in="SourceGraphic" stdDeviation="8" result="b" />
                <feColorMatrix in="b" type="matrix" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 22 -10" result="s" />
                <feMorphology in="s" operator="erode" radius="1" result="e" />
                <feFlood style={{ floodColor: 'var(--fu-line)' }} result="fl" />
                <feComposite in="fl" in2="s" operator="in" result="ra" />
                <feComposite in="ra" in2="e" operator="out" result="ring" />
                <feFlood style={{ floodColor: 'var(--fu-pop)' }} result="fp" />
                <feComposite in="fp" in2="e" operator="in" result="fc" />
                <feMerge>
                  <feMergeNode in="ring" />
                  <feMergeNode in="fc" />
                </feMerge>
              </filter>
            </defs>
            <g filter={`url(#${gid})`}>
              <rect x="0" y="0" width="252" height="52" rx="26" fill="#000" />
              <g className="fu-bx">
                <rect className="fu-bump" x="0" y="-14" width="66" height="80" rx="22" fill="#000" />
              </g>
            </g>
          </svg>

          <span className="fu-dash" aria-hidden="true" />
          <span className="fu-clip" aria-hidden="true">
            <span className="fu-tint" />
            <span className="fu-prog" />
            <span className="fu-fill" />
          </span>
          <span className={`fu-pct ${pctCls}`} aria-hidden="true">
            {pct}%
          </span>

          <span className="fu-ico" aria-hidden="true">
            <svg className="fu-cl" viewBox="0 0 24 24">
              <path className="fu-arr" d="M12 13v8" />
              <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
              <path className="fu-arr" d="m8 17 4-4 4 4" />
            </svg>
            <svg className="fu-ck" viewBox="0 0 24 24">
              <path d="m5 12.5 4.5 4.5L19 7.5" />
            </svg>
          </span>

          <span className="fu-lbls" aria-hidden="true">
            <span className="fu-l fu-l--idle">{L.idle}</span>
            <span className="fu-l fu-l--hover">{L.hover}</span>
            <span className="fu-l fu-l--name">{fname}</span>
            <span className="fu-l fu-l--done">{L.done}</span>
            <span className="fu-l fu-l--err">{L.error}</span>
          </span>

          <i className="fu-sp s1" aria-hidden="true" />
          <i className="fu-sp s2" aria-hidden="true" />
          <i className="fu-sp s3" aria-hidden="true" />

          <input
            className="fu-in"
            type="file"
            accept={accept}
            aria-label={L.inputAria}
            disabled={lock}
            onChange={onPick}
          />
        </div>
      </div>
    </div>
  );
});
