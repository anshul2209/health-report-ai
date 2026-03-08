import type { StatusKey } from '../types'

const STATUS_CONFIG: Record<StatusKey, { label: string; cls: string }> = {
  normal:      { label: 'Normal',      cls: 'normal' },
  high:        { label: 'High',        cls: 'high' },
  low:         { label: 'Low',         cls: 'low' },
  qualitative: { label: 'Text',        cls: 'na' },
  na:          { label: '—',           cls: 'na' },
}

interface Props {
  status: StatusKey
}

export default function StatusBadge({ status }: Props) {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.na
  return <span className={`badge ${cfg.cls}`}>{cfg.label}</span>
}
