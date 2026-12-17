/**
 * Wallet physics. Each card is a body with springs (position, rotation, scale), so any gesture
 * can interrupt the previous one. The rule of the illusion: a card only changes layer once its bottom edge
 * has left the mouth of the pocket, and it never goes through the leather.
 */
type Axis = 'x' | 'y' | 'r' | 's' | 'turn' | 'o'
type Values = Record<Axis, number>
/** rising: going up while still inside · fresh: just stored, gaining momentum · lowering: coming back over the pocket */
type Seat = 'pocket' | 'rising' | 'open' | 'fresh' | 'lowering' | 'leaving'
type Body = { id: string; el: HTMLElement; seat: Seat; z: number; p: Values; v: Values; t: Values; since: number; landing: boolean }

/** Stage in fixed units; the component scales it to fit. */
export const STAGE = { width: 400, height: 660 }
const FRONT_REST = 388
const DRAFT_Y = 6
const OPEN_Y = 20
const HIDDEN_Y = -260
const POCKET_Z = 50
const STEP = 0.006

const rest = (): Values => ({ x: 0, y: 0, r: 0, s: 1, turn: 0, o: 1 })
const still = (): Values => ({ x: 0, y: 0, r: 0, s: 0, turn: 0, o: 0 })
const AXES = Object.keys(rest()) as Axis[]

export function createWalletEngine({ draftEl, leather, onGone }: { draftEl: HTMLElement; /** Front and back of the pocket. */ leather: HTMLElement[]; onGone: (id: string) => void }) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const bodies = new Map<string, Body>()
  const make = (id: string, el: HTMLElement, seat: Seat): Body => ({ id, el, seat, z: 2, p: rest(), v: still(), t: rest(), since: 0, landing: false })
  const draft = make('', draftEl, 'open')
  Object.assign(draft.p, { y: HIDDEN_Y, o: 0 })
  draft.z = 70
  const wallet = { p: 0, v: 0 }
  let order: string[] = []
  let hovered: string | null = null
  let lean = 0
  let hasDraft = false
  let storingId: string | null = null
  let first = true
  let raf = 0
  let last = 0

  const inFront = () => [...bodies.values()].find((b) => b.seat === 'rising' || b.seat === 'open')

  function layout() {
    const seated = order.map((id) => bodies.get(id)!).filter((b) => b.seat === 'pocket')
    const n = seated.length
    const gap = n > 1 ? Math.min(45, 140 / (n - 1)) : 0
    const opened = inFront()
    const hi = opened ? -1 : seated.findIndex((b) => b.id === hovered)
    seated.forEach((b, i) => {
      b.z = 2 + i
      let y = FRONT_REST - (n - 1 - i) * gap + (opened ? 7 : 0)
      // The hovered card rises and its neighbors make room.
      if (hi >= 0) y += i === hi ? -24 : i > hi ? Math.max(4, 14 - (i - hi) * 3) : -Math.max(0, 6 - (hi - i) * 3)
      Object.assign(b.t, { x: 0, y, r: i === hi ? lean * 1.6 : 0, s: 1, o: 1 })
    })
    // The next blank card only comes down after the one just stored has gone in.
    const storing = [...bodies.values()].some((b) => b.id === storingId && (b.seat === 'fresh' || b.seat === 'lowering'))
    Object.assign(draft.t, hasDraft && !opened && !storing ? { y: DRAFT_Y, s: 1, o: 1 } : { y: HIDDEN_Y, s: 0.9, o: 0 })
  }

  function seatAs(b: Body, seat: Seat) {
    b.seat = seat
    b.since = performance.now()
    if (seat === 'rising') Object.assign(b.t, { x: 0, y: 150, r: lean * 2, s: 1, o: 1 })
    if (seat === 'open') { b.z = 80; Object.assign(b.t, { y: OPEN_Y, r: 0, s: 1.06, turn: Math.round(b.p.turn / 360) * 360 + 360 }) }
    if (seat === 'fresh') { b.z = 75; Object.assign(b.t, { y: -8, r: -2.5, s: 1, o: 1 }) }
    if (seat === 'lowering') Object.assign(b.t, { y: 165, r: 0, s: 1 })
    if (seat === 'leaving') { if (b.z > POCKET_Z) b.z = 79; Object.assign(b.t, { y: -280, r: -8, o: 0 }) }
    if (seat === 'pocket') { b.landing = true; if (b.id === storingId) storingId = null }
    b.el.toggleAttribute('data-shine', seat === 'open')
    layout()
  }

  /** Moves from one stage to the next based on the actual position, not on time. */
  function advance(b: Body, now: number) {
    if (b.seat === 'rising' && b.p.y < 205 && ![...bodies.values()].some((o) => o !== b && o.z > POCKET_Z && o.seat !== 'leaving')) seatAs(b, 'open')
    else if (b.seat === 'fresh' && now - b.since > 170) seatAs(b, 'lowering')
    else if (b.seat === 'lowering' && Math.abs(b.p.s - 1) < 0.012 && b.p.y > 135) seatAs(b, 'pocket')
    else if (b.seat === 'leaving' && b.p.o < 0.02) { bodies.delete(b.id); onGone(b.id) }
    if (b.landing && b.seat === 'pocket' && b.p.y > b.t.y - 22) { b.landing = false; if (!reduced) wallet.v = 230 }
  }

  function integrate(b: Body, dt: number) {
    if (reduced) { Object.assign(b.p, b.t); return false }
    let moving = false
    const n = Math.ceil(dt / STEP)
    const h = dt / n
    for (const a of AXES) {
      for (let i = 0; i < n; i++) {
        b.v[a] += ((b.t[a] - b.p[a]) * 150 - b.v[a] * 19) * h
        b.p[a] += b.v[a] * h
      }
      if (Math.abs(b.v[a]) > 0.01 || Math.abs(b.t[a] - b.p[a]) > 0.002) moving = true
      else { b.p[a] = b.t[a]; b.v[a] = 0 }
    }
    return moving
  }

  function paint(b: Body) {
    const { x, y, r, s, turn, o } = b.p
    b.el.style.transform = `translate3d(${x}px, ${y + (b.z < POCKET_Z ? wallet.p : 0)}px, 0) rotate(${r}deg) scale(${s})`
    b.el.style.opacity = String(Math.max(0, Math.min(1, o)))
    b.el.style.zIndex = String(b.z)
    b.el.style.setProperty('--pc-turn', `${turn}deg`)
  }

  function frame(now: number) {
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0.016
    last = now
    let moving = false
    for (const b of [...bodies.values(), draft]) {
      if (integrate(b, dt)) moving = true
      const before = b.seat
      if (b !== draft) advance(b, now)
      // Changed stage, or still on its way: there is a new target to reach.
      if (b.seat !== before || (b.seat !== 'pocket' && b.seat !== 'open')) moving = true
    }
    const n = Math.ceil(dt / STEP)
    for (let i = 0; i < n; i++) {
      wallet.v += (-wallet.p * 260 - wallet.v * 15) * (dt / n)
      wallet.p += wallet.v * (dt / n)
    }
    if (Math.abs(wallet.p) > 0.02 || Math.abs(wallet.v) > 0.1) moving = true
    else wallet.p = wallet.v = 0
    for (const b of [...bodies.values(), draft]) paint(b)
    for (const el of leather) el.style.transform = `translateY(${wallet.p}px) scale(${1 + wallet.p * 0.0012}, ${1 - wallet.p * 0.0016})`
    raf = moving ? requestAnimationFrame(frame) : 0
  }
  const kick = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame) } }

  return {
    /** Receives the React state. `elements` includes the ones leaving; `ids` does not. */
    sync(elements: Map<string, HTMLElement>, ids: string[], openId: string | null, draftOn: boolean) {
      const added = ids.filter((id) => !bodies.has(id))
      order = ids
      for (const [i, id] of added.entries()) {
        const b = make(id, elements.get(id)!, 'pocket')
        bodies.set(id, b)
        if (!first && draft.p.o > 0.5) {
          // Takes the place of the card that was being typed.
          Object.assign(b.p, draft.p)
          Object.assign(draft.p, { y: HIDDEN_Y, o: 0 })
          storingId = id
          seatAs(b, 'fresh')
        } else {
          b.p.y = -300 - i * 130
          b.landing = true
        }
      }
      for (const b of bodies.values()) {
        b.el = elements.get(b.id) ?? b.el
        if (!ids.includes(b.id)) { if (b.seat !== 'leaving') seatAs(b, 'leaving') }
        else if (b.id === openId) { if (b.seat !== 'rising' && b.seat !== 'open') seatAs(b, b.z > POCKET_Z ? 'open' : 'rising') }
        else if (b.seat === 'open') seatAs(b, 'lowering')
        else if (b.seat === 'rising') seatAs(b, 'pocket')
      }
      hasDraft = draftOn
      first = false
      layout()
      for (const b of [...bodies.values(), draft]) paint(b)
      kick()
    },
    /** `side`: from -1 (left) to 1 (right), so the card tilts towards the mouse. */
    hover(id: string | null, side = 0) {
      if (id !== hovered || id) { hovered = id; lean = side; layout(); kick() }
    },
    destroy() { cancelAnimationFrame(raf) },
  }
}
