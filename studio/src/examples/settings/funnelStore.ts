import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { STAGES, type StageId } from '../mocks/data'

export type FunnelStage = { id: StageId | string; title: string; color: string; prob: number }

type FunnelState = {
  stages: FunnelStage[]
  setStages: (s: FunnelStage[]) => void
  reset: () => void
}

const initial: FunnelStage[] = STAGES.map((s) => ({ id: s.id, title: s.title, color: s.color, prob: s.prob }))

/** Pipeline stages shared between Settings and the board. */
export const useFunnel = create<FunnelState>()(
  persist(
    (set) => ({
      stages: initial,
      setStages: (stages) => set({ stages }),
      reset: () => set({ stages: initial }),
    }),
    { name: 'glass.funnel' },
  ),
)
