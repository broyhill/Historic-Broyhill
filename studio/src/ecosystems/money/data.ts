// Money chain channel defs (E11 Budget · E60 Campaign Profit · E28 · E70) for the optics-bench plate.
// The month's budget beam refracts into these channels by spend share; saturation = ROAS ($ raised / $ spent).
// BGOP palette on the bands; the glass prism stays a neutral instrument. Fictional demo figures.

export type ChannelId = 'digital' | 'mail' | 'phone' | 'email'
export type Channel = { id: ChannelId; name: string; color: string; ink: string; soft: string; elasticity: number; blurb: string }

export const CHANNELS: Channel[] = [
  { id: 'digital', name: 'Digital', color: '#D7263D', ink: '#B01030', soft: '#FADEDF', elasticity: 0.62, blurb: 'Search, display and paid social' },
  { id: 'mail', name: 'Direct Mail', color: '#E6A62E', ink: '#B4791A', soft: '#FBEFD6', elasticity: 0.44, blurb: 'Letters, cards and premiums' },
  { id: 'phone', name: 'Phone', color: '#3D6EEF', ink: '#2A4FC0', soft: '#E4EAFD', elasticity: 0.7, blurb: 'Predictive dialer and call time' },
  { id: 'email', name: 'Email', color: '#8B5CF6', ink: '#6D3FD6', soft: '#EDE7FD', elasticity: 0.82, blurb: 'House file and acquisition sends' },
]

export const CHANNEL_IDS = CHANNELS.map((c) => c.id)
export const CH = Object.fromEntries(CHANNELS.map((c) => [c.id, c])) as Record<ChannelId, Channel>

/** Budget guardrails for the optimizer: no channel below / above this share. */
export const GUARDRAIL = { min: 0.08, max: 0.6 }
