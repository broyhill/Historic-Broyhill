// Donor pipeline stages for the NC First / BroyhillGOP funnel.
// Ported from Dealflow's sales stages and recolored to the BGOP ramp:
// cool slate (cold prospect) → periwinkle → sky → amber → coral → gold (gift landed).
// The gold "Donated" stage reads as the money moment and matches the cycle-goal ring.
// Everything here is the shape the signature funnel canvas needs — no donor records live in this file.

export type StageId = 'prospect' | 'identified' | 'engaged' | 'solicited' | 'pledged' | 'donated'
export type Stage = { id: StageId; name: string; prob: number; ink: string; glow: string; soft: string }

/** Ordinal ramp a donor moves along: identified in the file → rated → engaged → asked → pledged → gift processed. */
export const STAGES: Stage[] = [
  { id: 'prospect', name: 'Prospect', prob: 0.04, ink: '#94A3B8', glow: '#C3CBDE', soft: '#F1F5F9' },
  { id: 'identified', name: 'Identified', prob: 0.12, ink: '#8B8CF6', glow: '#A9B4F0', soft: '#EEF0FF' },
  { id: 'engaged', name: 'Engaged', prob: 0.28, ink: '#2B7BD8', glow: '#6AB0FF', soft: '#E8F1FC' },
  { id: 'solicited', name: 'Solicited', prob: 0.48, ink: '#D98A2B', glow: '#F2B560', soft: '#FCF1E0' },
  { id: 'pledged', name: 'Pledged', prob: 0.76, ink: '#D6453C', glow: '#F0836E', soft: '#FCE8E3' },
  { id: 'donated', name: 'Donated', prob: 1, ink: '#C21F36', glow: '#F2C14E', soft: '#FBF0D8' },
]

export const STAGE_INDEX = Object.fromEntries(STAGES.map((s, i) => [s.id, i])) as Record<StageId, number>
export const STAGE_BY_ID = Object.fromEntries(STAGES.map((s) => [s.id, s])) as Record<StageId, Stage>

/** The totals the funnel reads: donor count and dollars committed, per stage. */
export type StageTotals = Record<StageId, { count: number; value: number }>
