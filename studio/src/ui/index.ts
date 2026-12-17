// Glass design system — everything reusable across systems. Imports nothing from outside src/ui.
export { cn } from './lib/cn'
export { useSlidingPill } from './lib/useSlidingPill'

export { Button, buttonVariants, type ButtonProps } from './primitives/Button'
export { IconButton } from './primitives/IconButton'
export { Spinner } from './primitives/Spinner'
export { GlassCard, CardHeader } from './primitives/GlassCard'
export { Badge, type BadgeTone } from './primitives/Badge'
export { Avatar, initials, toneFor, type AvatarTone } from './primitives/Avatar'
export { BankLogo } from './primitives/BankLogo'

export { Field } from './forms/Field'
export { Input, Textarea, controlClass } from './forms/Input'
export { Switch, Checkbox } from './forms/Switch'
export { Select, type SelectOption } from './forms/Select'
export { SegmentedControl, type SegmentOption } from './forms/SegmentedControl'
export { Slider } from './forms/Slider'
export {
  FileUpload,
  type FileUploadHandle, type FileUploadLabels, type FileUploadPhase, type FileUploadProps,
} from './forms/FileUpload'

export { Stepper } from './navigation/Stepper'
export { Pagination } from './navigation/Pagination'

export { Toaster, toast } from './feedback/Toast'
export { EmptyState, ErrorState, Skeleton, ProgressRing, Progress } from './feedback/States'
export { LiveIndicator } from './feedback/LiveIndicator'

export { Dialog, Sheet } from './overlays/Dialog'
export { Menu, type MenuItem } from './overlays/Menu'

export { DataTable, type Column, type SortState } from './data/DataTable'
export { KanbanBoard, type KanbanColumn } from './data/KanbanBoard'

export { Background, NavList, Dock, Rail, type NavItem } from './layout/Navigation'

export { LineChart, BarChart, HBars, Donut, Gauge } from './charts/Charts'
export { FunnelFlow, PaceTrack, HeatCalendar, DivergingBars, Waterfall } from './charts/Insights'
export {
  BubbleChart, CHART_COLORS, ClockChart, Dot, GlassBars, GlowLine, HatchBar, PieChart, PillBars, PointerScale, RadarChart, RingChart, SegmentGauge, Sparkline,
  type Bubble, type ChartItem,
} from './charts/GlassCharts'
export { GlassPanel, GlassScene } from './layout/GlassScene'
export { irisSwitch } from './lib/irisSwitch'
export { useTween } from './lib/useTween'
export { useCountUp } from './lib/useCountUp'
export { useSequence, useInView } from './lib/useSequence'
export { ScanList, type ScanItem } from './data/ScanList'
export { FieldMapper, type FieldLink } from './data/FieldMapper'
export { MergeCard } from './data/MergeCard'
export { QuadSteps, type QuadStep } from './navigation/QuadSteps'
export { WaveChart } from './charts/WaveChart'
export { StepPill } from './navigation/StepPill'
export { TypeLine } from './feedback/TypeLine'
export { PaymentCard, type CardField, type CardFinish, type CardState } from './payment/PaymentCard'
export { isCardNumberValid, isExpiryValid, maskCardNumber, maskExpiry } from './payment/card'
export * from './card-id'
export { WarpCarousel, type WarpItem, type WarpLayout } from './carousel/WarpCarousel'
export type { CardPainter, WarpEffect } from './carousel/warpEngine'
export { CardCarousel, type WalletCard } from './payment/CardCarousel'
export { CardWallet, cardTitle, type DraftCard, type SavedCard } from './payment/CardWallet'
export { useCardIdentity } from './payment/useCardIdentity'
