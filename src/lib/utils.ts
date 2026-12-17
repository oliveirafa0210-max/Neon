import type { Status } from './types'

export const LOCATIONS = ['Geladeira', 'Salão / Loja', 'Depósito Fundo', 'Prateleira A', 'Prateleira B', 'Câmara Fria']
export const UNIT_TYPES = ['Fardos/Caixas', 'Unidades']

export interface Prazos {
  red: number
  yellow: number
}

const PRAZOS_KEY = 'neon-prazos'
export const DEFAULT_PRAZOS: Prazos = { red: 7, yellow: 30 }

export function loadPrazos(): Prazos {
  try {
    const raw = JSON.parse(localStorage.getItem(PRAZOS_KEY) || 'null')
    if (raw && typeof raw.red === 'number' && typeof raw.yellow === 'number') return raw
  } catch {
    /* ignora */
  }
  return DEFAULT_PRAZOS
}

export function savePrazos(p: Prazos) {
  localStorage.setItem(PRAZOS_KEY, JSON.stringify(p))
}

/** Dias até o vencimento (negativo = vencido). Compara apenas datas, sem horas. */
export function daysUntil(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number)
  const exp = new Date(y, m - 1, d)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.round((exp.getTime() - today.getTime()) / 86400000)
}

export function statusOf(days: number, p: Prazos): Status {
  if (days <= p.red) return 'red'
  if (days <= p.yellow) return 'yellow'
  return 'green'
}

export const STATUS_STYLE: Record<Status, { label: string; bar: string; chip: string; dot: string }> = {
  red: { label: 'Urgente', bar: 'border-l-red-500', chip: 'bg-red-100 text-red-700', dot: 'bg-red-500' },
  yellow: { label: 'Atenção / Promoção', bar: 'border-l-amber-400', chip: 'bg-amber-100 text-amber-700', dot: 'bg-amber-400' },
  green: { label: 'Prazo Bom', bar: 'border-l-emerald-500', chip: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500' },
}

export function daysLabel(d: number): string {
  if (d < 0) return `Vencido há ${Math.abs(d)} dia${Math.abs(d) === 1 ? '' : 's'}`
  if (d === 0) return 'Vence hoje'
  return `${d} dia${d === 1 ? '' : 's'} restante${d === 1 ? '' : 's'}`
}

export function fmtDate(s: string): string {
  const [y, m, d] = s.split('-')
  return `${d}/${m}/${y}`
}
