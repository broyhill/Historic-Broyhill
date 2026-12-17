// Mock data used only by the Settings page.

export type UserRow = { name: string; email: string; role: Role; status: 'Active' | 'Invite sent'; last: string }
export type Role = 'Admin' | 'Manager' | 'Sales rep' | 'Support agent'

export const ROLES: Role[] = ['Admin', 'Manager', 'Sales rep', 'Support agent']

export const INITIAL_USERS: UserRow[] = [
  { name: 'Helena Duarte', email: 'helena@example.com', role: 'Admin', status: 'Active', last: 'Now' },
  { name: 'Caio Menezes', email: 'caio@example.com', role: 'Manager', status: 'Active', last: '2 hours ago' },
  { name: 'Ada Fisher', email: 'ada@example.com', role: 'Sales rep', status: 'Active', last: 'Yesterday, 18:40' },
  { name: 'Rafael Moore', email: 'rafael@example.com', role: 'Sales rep', status: 'Active', last: 'Today, 08:12' },
  { name: 'Beatrice Nolan', email: 'beatrice@example.com', role: 'Support agent', status: 'Invite sent', last: '—' },
]

export const PERMISSIONS: { label: string; cells: [string, string, string, string] }[] = [
  { label: 'View contacts', cells: ['✓', '✓', 'Own records only', '✓'] },
  { label: 'Edit the pipeline', cells: ['✓', '✓', '✓', '—'] },
  { label: 'Export data', cells: ['✓', '✓', '—', '—'] },
  { label: 'Manage users', cells: ['✓', '—', '—', '—'] },
  { label: 'Configure integrations', cells: ['✓', '✓', '—', '—'] },
  { label: 'View billing', cells: ['✓', '—', '—', '—'] },
]

export type IntegrationKey = 'whatsapp' | 'instagram' | 'gmail' | 'gcal' | 'slack' | 'webhooks' | 'api' | 'meta'
export type Integration = {
  key: IntegrationKey
  name: string
  desc: string
  color: string
  letter: string
}

export const INTEGRATIONS: Integration[] = [
  { key: 'whatsapp', name: 'WhatsApp Business', desc: 'Customer messages straight into Conversations.', color: '#1FA855', letter: 'W' },
  { key: 'instagram', name: 'Instagram Direct', desc: 'Messages and comments in Conversations.', color: '#C83A75', letter: 'I' },
  { key: 'gmail', name: 'Gmail', desc: 'Emails synced to the timeline.', color: '#D9483B', letter: 'G' },
  { key: 'gcal', name: 'Google Calendar', desc: 'Two-way sync with your team calendar.', color: '#4C7FE0', letter: 'C' },
  { key: 'slack', name: 'Slack', desc: 'Alerts for won deals and mentions.', color: '#6B3FA0', letter: 'S' },
  { key: 'webhooks', name: 'Webhooks', desc: 'Send CRM events to your systems.', color: '#5B6472', letter: 'W' },
  { key: 'api', name: 'REST API', desc: 'Access keys and documentation.', color: '#0F766E', letter: 'A' },
  { key: 'meta', name: 'Meta Ads', desc: 'Campaign leads come in as contacts.', color: '#1877F2', letter: 'M' },
]

export const DEFAULT_INTEGRATIONS: Record<IntegrationKey, boolean> = {
  whatsapp: true, instagram: true, gmail: false, gcal: true, slack: false, webhooks: false, api: true, meta: false,
}

export type PlanKey = 'Starter' | 'Pro' | 'Business'
export type Plan = { key: PlanKey; price: number; feats: string[] }

export const PLANS: Plan[] = [
  { key: 'Starter', price: 49, feats: ['Up to 10 seats', 'Contacts, companies and board', 'Team calendar', 'Email support'] },
  { key: 'Pro', price: 89, feats: ['Up to 50 seats', 'Multichannel conversations', 'Advanced reports', 'CSV import'] },
  { key: 'Business', price: 129, feats: ['Unlimited seats', 'AI assistant', 'Integrations and API', 'Dedicated success manager'] },
]

export const TIMEZONES = [
  { value: 'America/Sao_Paulo', label: 'San Francisco', description: 'GMT−3' },
  { value: 'America/Manaus', label: 'Manaus', description: 'GMT−4' },
  { value: 'America/Recife', label: 'Denver', description: 'GMT−3' },
  { value: 'America/Noronha', label: 'Fernando de Noronha', description: 'GMT−2' },
  { value: 'America/New_York', label: 'New York', description: 'GMT−5' },
  { value: 'America/Los_Angeles', label: 'Los Angeles', description: 'GMT−8' },
  { value: 'Europe/Lisbon', label: 'Lisbon', description: 'GMT+0' },
  { value: 'Europe/London', label: 'London', description: 'GMT+0' },
  { value: 'Europe/Madrid', label: 'Madrid', description: 'GMT+1' },
  { value: 'Asia/Tokyo', label: 'Tokyo', description: 'GMT+9' },
]

export const CURRENCIES = [
  { value: 'BRL', label: 'Brazilian real (R$)', description: 'BRL' },
  { value: 'USD', label: 'US dollar ($)', description: 'USD' },
  { value: 'EUR', label: 'Euro (€)', description: 'EUR' },
  { value: 'GBP', label: 'Pound (£)', description: 'GBP' },
]

export const STAGE_PALETTE = ['#8FB8F0', '#F2C65A', '#B6A4F0', '#F0A05A', '#4CC38A', '#E58AB3', '#3FBFA8', '#E5484D']

export const LOG_TYPES: { value: string; label: string; color: string }[] = [
  { value: 'Access', label: 'Access', color: '#7AA7FF' },
  { value: 'Data', label: 'Data', color: '#4CC38A' },
  { value: 'Settings', label: 'Settings', color: '#F2A93B' },
  { value: 'Integrations', label: 'Integrations', color: '#B6A4F0' },
]

export type LogRow = { who: string; what: string; type: string; when: string; ip: string }

export const LOGS: LogRow[] = [
  { who: 'Helena Duarte', what: 'signed in with two-step verification', type: 'Access', when: 'Today, 09:02', ip: 'IP 189.40.12.40' },
  { who: 'Caio Menezes', what: 'moved "Annual renewal" to Negotiation', type: 'Data', when: 'Today, 08:47', ip: 'IP 189.40.19.43' },
  { who: 'Ada Fisher', what: 'imported 21 contacts from contacts.csv', type: 'Data', when: 'Yesterday, 17:20', ip: 'IP 189.40.26.46' },
  { who: 'Helena Duarte', what: 'changed the "Proposal" stage to 55%', type: 'Settings', when: 'Yesterday, 16:05', ip: 'IP 189.40.33.49' },
  { who: 'System', what: 'synced 34 events from Google Calendar', type: 'Integrations', when: 'Yesterday, 14:00', ip: 'IP 189.40.40.52' },
  { who: 'Rafael Moore', what: 'exported the company list', type: 'Data', when: 'Yesterday, 11:32', ip: 'IP 189.40.47.55' },
  { who: 'Helena Duarte', what: 'invited beatrice@example.com as Support agent', type: 'Settings', when: 'Nov 15, 10:18', ip: 'IP 189.40.54.58' },
  { who: 'Caio Menezes', what: 'connected WhatsApp Business', type: 'Integrations', when: 'Nov 14, 15:40', ip: 'IP 189.40.61.61' },
  { who: 'Ada Fisher', what: 'signed in from a new device (Windows · Edge)', type: 'Access', when: 'Nov 14, 08:55', ip: 'IP 189.40.68.64' },
  { who: 'Helena Duarte', what: 'changed the workspace theme', type: 'Settings', when: 'Nov 13, 19:02', ip: 'IP 189.40.75.67' },
]

export const SEATS_TOTAL = 25
