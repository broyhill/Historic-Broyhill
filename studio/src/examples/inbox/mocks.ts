// Mock data for the Conversations page.
// Only the Inbox page reads this; do not edit shared mocks here.

export type Channel = 'wa' | 'ig' | 'em' | 'web'
export type ConvStatus = 'open' | 'pending' | 'resolved'
export type ContactStatus = 'lead' | 'qual' | 'client' | 'inactive'
export type MsgDir = 'in' | 'out' | 'note' | 'bot'

export type Message = {
  dir: MsgDir
  text: string
  time: string
  day: string
  who?: string
  tick?: boolean
}

export type Conversation = {
  id: string
  name: string
  ch: Channel
  company: string
  role: string
  phone: string
  email: string
  owner: string
  cst: ContactStatus
  tags: string[]
  last: string
  tm: string
  unread: number
  wait: number
  bot: boolean
  st: ConvStatus
  origin: string
  openValue: number
  deals: number
  ltv: number
  csat: string
  apDate: string
  apTime: string
  apTitle: string
  sum?: string
  next?: string
  suggest?: string
  whisper?: string
  en?: string
  tone?: string
  free?: string
}

export const CHANNEL_LABEL: Record<Channel, string> = {
  wa: 'WhatsApp',
  ig: 'Instagram',
  em: 'Email',
  web: 'Website chat',
}

export const CHANNEL_DOT: Record<Channel, string> = {
  wa: '#1FA855',
  ig: '#C83A75',
  em: '#4C7FE0',
  web: '#7D6BE8',
}

export const CONV_STATUS: { value: ConvStatus; label: string; short: string; color: string; sub: (n: number) => string }[] = [
  { value: 'open', label: 'Open', short: 'Open', color: '#4CC38A', sub: (n) => `${n} conversations` },
  { value: 'pending', label: 'Pending', short: 'Pending', color: '#F2A93B', sub: (n) => `${n} conversations` },
  { value: 'resolved', label: 'Resolved', short: 'Resolved', color: '#8FB8F0', sub: (n) => `${n} conversations` },
]

export const CONV_STATUS_CHIP: Record<ConvStatus, { label: string; tone: 'success' | 'warning' | 'neutral' }> = {
  open: { label: 'Open', tone: 'success' },
  pending: { label: 'Pending', tone: 'warning' },
  resolved: { label: 'Resolved', tone: 'neutral' },
}

export const QUICK_REPLIES = [
  'Hi! How can I help?',
  'Let me check and get right back to you.',
  'Can I book a quick call?',
  'Thanks for reaching out!',
]

export const AI_REPLIES = [
  'Perfect, thank you!',
  "Sounds good. I'll wait for it.",
  'Does 15:00 work?',
  "Great, I'll share it with the team here.",
  'Got it. Is support included?',
]

const m = (dir: MsgDir, text: string, time: string, day = 'Today', who = '', tick = false): Message => ({
  dir, text, time, day, who, tick,
})

export const CONVERSATIONS: Conversation[] = [
  {
    id: 'c1', name: 'Mariana Reyes', ch: 'wa', company: 'Palmera Group', role: 'Operations director',
    phone: '(555) 010-4410', email: 'mariana.reyes@palmeragroup.com', owner: 'Helena Duarte', cst: 'qual',
    tags: ['Proposal', 'VIP'], last: 'Perfect! Can you send the revised proposal today?',
    tm: '09:40', unread: 2, wait: 12, bot: false, st: 'open', origin: 'Referral',
    openValue: 48600, deals: 2, ltv: 126000, csat: '4.8',
    apDate: '2026-11-19', apTime: '10:00', apTitle: 'Contract signing',
    sum: 'Received the Business plan proposal and asked about a discount above 40 seats. You confirmed 8% off.',
    next: 'send the revised proposal today and schedule the signing for Thursday.',
    suggest: "Of course, Mariana! I'll send the revised proposal today by 16:00, with the 8% discount for 45 seats. Can I book a quick call tomorrow to go over any last questions?",
    whisper: 'high buying intent (asked for a proposal the same day). Budget of up to $52k. High priority for legal to review the contract.',
    en: '¡Perfecto! ¿Pueden enviar la propuesta revisada hoy?',
    tone: "Positive, with urgency (82% confidence). Mariana shows strong interest and expects speed. Avoid generic answers; confirm when you'll send it.",
    free: 'wants to close this month. The only objection was the price per seat above 40 users, already solved with the discount.',
  },
  {
    id: 'c2', name: 'Bruno Lima', ch: 'ig', company: 'Mesa Verde', role: 'Partner',
    phone: '(555) 010-0031', email: 'bruno@mesaverde.com', owner: 'Caio Menezes', cst: 'lead',
    tags: ['Ad'], last: 'How long does onboarding take?',
    tm: '09:34', unread: 1, wait: 6, bot: true, st: 'open', origin: 'Instagram Ads',
    openValue: 21900, deals: 1, ltv: 0, csat: '—',
    apDate: '2026-11-20', apTime: '15:00', apTitle: 'Product demo',
    sum: 'Came from the Instagram ad and was handled by the AI.',
    suggest: 'Hi, Bruno! Onboarding takes 7 to 10 business days, training included. Want me to book a 30-minute demo on Friday at 15:00?',
    en: '¿Cuál es el plazo de implementación?',
  },
  {
    id: 'c3', name: 'Carla Mendes', ch: 'em', company: 'Alder & Co.', role: 'Purchasing manager',
    phone: '(555) 010-2219', email: 'carla.mendes@alderco.com', owner: 'Caio Menezes', cst: 'client',
    tags: ['Contract'], last: 'Attached is the signed contract.',
    tm: '09:15', unread: 0, wait: 0, bot: false, st: 'open', origin: 'Outbound',
    openValue: 0, deals: 1, ltv: 92000, csat: '4.9',
    apDate: '2026-11-24', apTime: '11:00', apTitle: 'Onboarding kickoff',
    sum: 'Sent back the signed contract.',
    suggest: 'Thank you, Carla! Contract received. Our onboarding team will reach out today to book the kickoff.',
    tone: 'Formal and satisfied (88% confidence).',
  },
  {
    id: 'c4', name: 'Diego Stone', ch: 'wa', company: 'Cedar Ridge', role: 'Sales director',
    phone: '(555) 010-4012', email: 'diego@cedarridge.com', owner: 'Helena Duarte', cst: 'qual',
    tags: ['Demo'], last: 'Can we move it to Thursday?',
    tm: '08:52', unread: 1, wait: 48, bot: false, st: 'pending', origin: 'Event',
    openValue: 36400, deals: 1, ltv: 0, csat: '—',
    apDate: '2026-11-18', apTime: '10:00', apTitle: 'Demo (reschedule)',
    suggest: 'Sure, Diego! Does Thursday at 10:00 or 15:00 work better for you?',
    tone: 'Neutral, slightly busy (70% confidence). Offer two fixed times.',
  },
  {
    id: 'c5', name: 'Elisa Prado', ch: 'web', company: 'Atlas Health', role: 'Coordinator',
    phone: '(555) 010-8821', email: 'elisa.prado@atlashealth.com', owner: 'Rafael Moore', cst: 'lead',
    tags: ['Website'], last: "Hi! I'd like to know about the Business plan",
    tm: '07:58', unread: 1, wait: 102, bot: true, st: 'open', origin: 'Website',
    openValue: 0, deals: 0, ltv: 0, csat: '—',
    apDate: '2026-11-21', apTime: '09:30', apTitle: 'Qualification call',
  },
  {
    id: 'c6', name: 'Felix Anders', ch: 'wa', company: 'Linden Labs', role: 'CTO',
    phone: '(555) 010-1122', email: 'felix@lindenlabs.com', owner: 'Ada Fisher', cst: 'client',
    tags: ['Support'], last: 'Thanks for the help!',
    tm: 'yesterday', unread: 0, wait: 0, bot: false, st: 'resolved', origin: 'Referral',
    openValue: 0, deals: 2, ltv: 210000, csat: '5.0',
    apDate: '2026-12-02', apTime: '14:00', apTitle: 'Quarterly review',
  },
  {
    id: 'c7', name: 'Gabriela Reed', ch: 'ig', company: 'Boreal Edu', role: 'Director',
    phone: '(555) 010-5566', email: 'gabriela@boreal.edu', owner: 'Rafael Moore', cst: 'lead',
    tags: ['Expansion'], last: 'Do you operate in Chicago?',
    tm: 'yesterday', unread: 0, wait: 0, bot: false, st: 'pending', origin: 'Instagram',
    openValue: 12800, deals: 1, ltv: 0, csat: '—',
    apDate: '2026-11-25', apTime: '16:00', apTitle: 'Presentation',
  },
  {
    id: 'c8', name: 'Henry Mellor', ch: 'em', company: 'Quartz Finance', role: 'Financial analyst',
    phone: '(555) 010-0099', email: 'henry@quartzfinance.com', owner: 'Ada Fisher', cst: 'client',
    tags: ['Finance'], last: 'I got the invoice, but the amount is different from what we agreed.',
    tm: 'yesterday', unread: 0, wait: 0, bot: false, st: 'open', origin: 'Outbound',
    openValue: 0, deals: 1, ltv: 64000, csat: '4.1',
    apDate: '2026-11-18', apTime: '14:30', apTitle: 'Call about the invoice',
    whisper: 'check whether the 8% discount was applied to the November invoice before replying.',
    tone: 'Worried, but polite (76% confidence).',
  },
]

export const MESSAGES: Record<string, Message[]> = {
  c1: [
    m('in', 'Good morning! I got the Business plan proposal, thank you.', '09:12'),
    m('out', 'Good morning, Mariana! Great. Any questions about the items?', '09:20', 'Today', '', true),
    m('in', 'Yes. Does the price per seat drop if we go over 40 users?', '09:24'),
    m('note', 'Her budget goes up to $52k. We can offer 8% above 40 seats.', '09:26', 'Today', 'Internal note · Caio'),
    m('out', 'It does! Above 40 seats we apply an 8% discount to all of them.', '09:31', 'Today', '', true),
    m('in', 'Perfect! Can you send the revised proposal today?', '09:40'),
  ],
  c2: [
    m('in', 'Hi! I saw your ad.', '09:02'),
    m('bot', "Hi, Bruno! I'm the virtual assistant. I can help with plans, timelines or book a demo.", '09:02', 'Today', 'AI assistant'),
    m('in', 'How long does onboarding take?', '09:34'),
  ],
  c3: [
    m('out', 'Carla, here is the contract for signature.', '17:10', 'Yesterday', '', true),
    m('in', 'Attached is the signed contract.', '09:15'),
  ],
  c4: [
    m('out', 'Diego, confirming our demo tomorrow at 10:00.', '08:30', 'Today', '', true),
    m('in', 'Can we move it to Thursday?', '08:52'),
  ],
  c5: [
    m('in', "Hi! I'd like to know about the Business plan", '07:58'),
    m('bot', 'Hi, Elisa! Business includes 40 seats, automations and advanced reports. Want me to bring in a specialist?', '07:58', 'Today', 'AI assistant'),
  ],
  c6: [
    m('in', 'Access is working again.', '16:40', 'Yesterday'),
    m('out', "Great! We're here if you need anything.", '16:42', 'Yesterday', '', true),
    m('in', 'Thanks for the help!', '16:45', 'Yesterday'),
  ],
  c7: [m('in', 'Do you operate in Chicago?', '18:20', 'Yesterday')],
  c8: [
    m('in', 'I got the invoice, but the amount is different from what we agreed.', '16:05', 'Yesterday'),
    m('note', 'Check whether the 8% discount was applied.', '16:20', 'Yesterday', 'Internal note · Ada'),
  ],
}

export const AI_ACTIONS = [
  { id: 'summarize' as const, label: 'Summarize conversation', hint: 'Summary in up to 5 points' },
  { id: 'suggest' as const, label: 'Suggest a reply', hint: 'A reply ready to send' },
  { id: 'whisper' as const, label: 'Whisper to the team', hint: 'Internal note; not sent to the customer' },
  { id: 'translate' as const, label: 'Translate', hint: 'ES ↔ EN for the last message' },
  { id: 'tone' as const, label: 'Tone analysis', hint: 'Customer mood' },
]

export type AiKind = (typeof AI_ACTIONS)[number]['id'] | 'free'

export function aiTextFor(kind: AiKind, c: Conversation, msgs: Message[], q?: string): string {
  const lastIn = [...msgs].reverse().find((x) => x.dir === 'in')?.text ?? ''
  const first = c.name.split(' ')[0]
  const chL = CHANNEL_LABEL[c.ch].toLowerCase()
  if (kind === 'summarize') {
    return (
      `• ${first} is on ${CHANNEL_LABEL[c.ch]}, on behalf of ${c.company}.\n` +
      `• ${c.sum ?? 'Showed interest in the plans and is waiting to hear back.'}\n` +
      `• Last message: “${lastIn}”\n` +
      `• Owner: ${c.owner}.\n` +
      `• Next step: ${c.next ?? 'reply today and offer a quick call.'}`
    )
  }
  if (kind === 'suggest') return c.suggest ?? `Hi, ${first}! Thanks for your message. I'll check this now and get back to you today. Can I call you tomorrow at 10:00 to go over the details?`
  if (kind === 'whisper') return `For the team: ${c.whisper ?? `${first} is waiting to hear back. Prioritize the reply and log the next step on the record.`}`
  if (kind === 'translate') return `ES: “${c.en ?? '¡Gracias! ¿Puedes responderme hoy?'}”`
  if (kind === 'tone') return c.tone ?? `Neutral and to the point (74% confidence). ${first} expects speed; reply with a clear deadline.`
  return `On “${q ?? ''}”: from the history, ${first} ${c.free ?? `wants a quick, direct answer on ${chL}. I suggest confirming timelines and offering a short call.`}`
}
