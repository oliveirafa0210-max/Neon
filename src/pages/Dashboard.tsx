import { useEffect, useMemo, useState } from 'react'
import { Camera, Minus, Pencil, Search, Trash2, Hash, PackagePlus, Store } from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { Batch } from '../lib/types'
import { daysUntil, daysLabel, fmtDate, type Prazos } from '../lib/utils'
import BarcodeScanner from '../components/BarcodeScanner'
import EditBatchModal from '../components/EditBatchModal'
import Toast from '../components/Toast'

type TabFilter = 'all' | 'expired' | '15d' | '30d' | '45d' | 'more'

interface Props {
  name: string
  prazos: Prazos
  onNew: () => void
  onOpenConfig: () => void
}

function getBucket(days: number): Exclude<TabFilter, 'all'> {
  if (days < 0) return 'expired'
  if (days <= 15) return '15d'
  if (days <= 30) return '30d'
  if (days <= 45) return '45d'
  return 'more'
}

function fmtDateTime(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) + ' às ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

const BUCKET_STYLE: Record<Exclude<TabFilter, 'all'>, { label: string; bar: string; chip: string }> = {
  expired: { label: 'Vencido', bar: 'border-l-red-600', chip: 'bg-red-100 text-red-700' },
  '15d': { label: 'Até 15 dias', bar: 'border-l-orange-500', chip: 'bg-orange-100 text-orange-700' },
  '30d': { label: 'Até 30 dias', bar: 'border-l-amber-400', chip: 'bg-amber-100 text-amber-700' },
  '45d': { label: 'Até 45 dias', bar: 'border-l-blue-500', chip: 'bg-blue-100 text-blue-700' },
  more: { label: '+ de 45 dias', bar: 'border-l-emerald-500', chip: 'bg-emerald-100 text-emerald-700' },
}

export default function Dashboard({ name, onNew }: Props) {
  const [batches, setBatches] = useState<Batch[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<TabFilter>('expired')
  const [storeFilter, setStoreFilter] = useState<string>('all')
  const [q, setQ] = useState('')
  const [scanning, setScanning] = useState(false)
  const [editing, setEditing] = useState<Batch | null>(null)
  const [toast, setToast] = useState('')

  const flash = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(''), 2800)
  }

  const load = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('batches')
      .select('*, products(id, name, barcode, category)')
      .order('expiration_date', { ascending: true })
    if (error) flash('Erro ao carregar: ' + error.message)
    setBatches((data as unknown as Batch[]) ?? [])
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  const rows = useMemo(
    () => batches.map((b) => ({ b, d: daysUntil(b.expiration_date), bucket: getBucket(daysUntil(b.expiration_date)) })),
    [batches],
  )

  const stores = useMemo(() => {
    const s = new Set<string>(['Barracão', 'Loja 1', 'Loja 2'])
    batches.forEach((b) => {
      if (b.created_by) s.add(b.created_by)
      if (b.updated_by) s.add(b.updated_by)
    })
    return Array.from(s)
  }, [batches])

  const counts = useMemo(() => {
    const c = { expired: 0, '15d': 0, '30d': 0, '45d': 0, more: 0 }
    rows.forEach((r) => {
      if (storeFilter !== 'all' && r.b.created_by !== storeFilter && r.b.updated_by !== storeFilter) return
      c[r.bucket]++
    })
    return c
  }, [rows, storeFilter])

  const filtered = rows.filter((r) => {
    if (filter !== 'all' && r.bucket !== filter) return false
    if (storeFilter !== 'all' && r.b.created_by !== storeFilter && r.b.updated_by !== storeFilter) return false
    if (!q.trim()) return true
    const term = q.trim().toLowerCase()
    return (r.b.products?.name ?? '').toLowerCase().includes(term) || (r.b.products?.barcode ?? '').includes(q.trim())
  })

  const baixa = async (b: Batch) => {
    const nq = b.quantity - 1
    const res =
      nq <= 0
        ? await supabase.from('batches').delete().eq('id', b.id)
        : await supabase.from('batches').update({ quantity: nq, updated_by: name, updated_at: new Date().toISOString() }).eq('id', b.id)
    if (res.error) return flash(res.error.message)
    flash(nq <= 0 ? 'Último item baixado. Lote removido.' : 'Baixa de 1 registrada por ' + name + '.')
    load()
  }

  const excluir = async (b: Batch) => {
    if (!confirm('Excluir o lote de ' + (b.products?.name ?? '') + '?')) return
    const { error } = await supabase.from('batches').delete().eq('id', b.id)
    if (error) return flash(error.message)
    flash('Lote excluído.')
    load()
  }

  const excluirTudoDaAba = async () => {
    if (filtered.length === 0) return
    const names: Record<TabFilter, string> = {
      expired: 'Vencidos',
      '15d': '15 dias',
      '30d': '30 dias',
      '45d': '45 dias',
      more: '+45 dias',
      all: 'Todos',
    }
    if (!confirm('Apagar TODOS os ' + filtered.length + ' lote(s) da aba "' + names[filter] + '"?')) return
    const ids = filtered.map((r) => r.b.id)
    const { error } = await supabase.from('batches').delete().in('id', ids)
    if (error) return flash('Erro ao apagar: ' + error.message)
    flash(ids.length + ' lote(s) apagado(s).')
    load()
  }

  const tabs: { key: TabFilter; label: string; count: number; cls: string }[] = [
    { key: 'expired', label: '🔴 Vencidos', count: counts.expired, cls: 'border-red-200 bg-red-50 text-red-700' },
    { key: '15d', label: '🟠 15 dias', count: counts['15d'], cls: 'border-orange-200 bg-orange-50 text-orange-700' },
    { key: '30d', label: '🟡 30 dias', count: counts['30d'], cls: 'border-amber-200 bg-amber-50 text-amber-700' },
    { key: '45d', label: '🔵 45 dias', count: counts['45d'], cls: 'border-blue-200 bg-blue-50 text-blue-700' },
  ]
  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 pb-28 pt-4 md:pb-8 md:pt-24">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-slate-800">Unidade: {name}</h2>
          <p className="text-sm text-slate-500">Controle de validade compartilhado</p>
        </div>
        <button
          onClick={() => setFilter(filter === 'all' ? 'expired' : 'all')}
          className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600"
        >
          {filter === 'all' ? 'Voltar às abas' : 'Ver todos (' + batches.length + ')'}
        </button>
      </div>

      <button onClick={onNew} className="btn-primary w-full">
        <PackagePlus size={22} /> + Cadastrar Validade / Lote
      </button>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs font-semibold text-slate-500 mr-1">Unidade:</span>
        <button
          onClick={() => setStoreFilter('all')}
          className={'rounded-full px-3 py-1 text-xs font-semibold ' + (storeFilter === 'all' ? 'bg-primary text-white' : 'bg-white border border-slate-200 text-slate-600')}
        >
          Todas
        </button>
        {stores.map((st) => (
          <button
            key={st}
            onClick={() => setStoreFilter(st)}
            className={'rounded-full px-3 py-1 text-xs font-semibold ' + (storeFilter === st ? 'bg-primary text-white' : 'bg-white border border-slate-200 text-slate-600')}
          >
            {st}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {tabs.map((c) => (
          <button
            key={c.key}
            onClick={() => setFilter(c.key)}
            className={'rounded-2xl border p-3 text-left transition ' + c.cls + (filter === c.key ? ' ring-2 ring-primary' : ' opacity-85')}
          >
            <div className="text-2xl font-extrabold">{c.count}</div>
            <div className="text-xs font-bold leading-tight">{c.label}</div>
          </button>
        ))}
      </div>

      {counts.more > 0 && (
        <div className="flex justify-end">
          <button onClick={() => setFilter('more')} className="text-xs font-semibold text-emerald-700">
            🟢 Ver lotes acima de 45 dias ({counts.more})
          </button>
        </div>
      )}

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input className="input pl-10" placeholder="Buscar por nome ou código" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <button onClick={() => setScanning(true)} className="btn-ghost px-4" aria-label="Ler código com câmera">
          <Camera size={20} />
        </button>
      </div>

      {!loading && filtered.length > 0 && (
        <div className="flex items-center justify-between rounded-2xl border border-red-100 bg-red-50/60 px-3 py-2">
          <span className="text-xs font-semibold text-slate-600">Exibindo {filtered.length} lote(s)</span>
          <button onClick={excluirTudoDaAba} className="flex items-center gap-1.5 rounded-xl bg-red-600 px-3 py-2 text-xs font-bold text-white">
            <Trash2 size={14} /> Apagar todos desta aba ({filtered.length})
          </button>
        </div>
      )}

      {loading ? (
        <p className="py-10 text-center text-slate-400">Carregando...</p>
      ) : filtered.length === 0 ? (
        <div className="card py-10 text-center text-slate-400">Nenhum lote encontrado nesta aba.</div>
      ) : (
        <ul className="space-y-3">
          {filtered.map(({ b, d, bucket }) => {
            const st = BUCKET_STYLE[bucket]
            return (
              <li key={b.id} className={'card border-l-4 ' + st.bar}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate font-bold text-slate-800">{b.products?.name}</h3>
                    <p className="text-xs text-slate-500">{b.products?.category || 'Sem categoria'}</p>
                  </div>
                  <span className={'shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ' + st.chip}>{st.label}</span>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                  <div className="rounded-xl bg-slate-50 p-2">
                    <div className="text-[11px] text-slate-400">Quantidade</div>
                    <div className="font-semibold">{b.quantity} {b.unit_type}</div>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-2">
                    <div className="text-[11px] text-slate-400">Validade</div>
                    <div className="font-semibold">{fmtDate(b.expiration_date)}</div>
                    <div className={'text-xs font-semibold ' + (d < 0 ? 'text-red-600' : 'text-slate-500')}>{daysLabel(d)}</div>
                  </div>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-blue-50/70 px-3 py-2 text-xs">
                  <div className="flex items-center gap-1.5 text-slate-700">
                    <Store size={14} className="text-primary" />
                    Cadastrado por: <strong className="text-slate-900">{b.created_by || '—'}</strong>
                  </div>
                  {b.batch_number && (
                    <div className="flex items-center gap-1 text-slate-500">
                      <Hash size={13} /> Lote: {b.batch_number}
                    </div>
                  )}
                </div>

                {b.updated_by && (
                  <p className="mt-1.5 text-xs text-slate-500">
                    Última edição/baixa: <strong className="text-primary">{b.updated_by}</strong> ({fmtDateTime(b.updated_at)})
                  </p>
                )}

                <div className="mt-3 grid grid-cols-3 gap-2">
                  <button onClick={() => baixa(b)} className="btn-primary !py-3 !text-sm"><Minus size={16} /> Dar Baixa (-1)</button>
                  <button onClick={() => setEditing(b)} className="btn-ghost !py-3 !text-sm"><Pencil size={16} /> Editar Lote</button>
                  <button onClick={() => excluir(b)} className="btn-danger !py-3 !text-sm"><Trash2 size={16} /> Zerar/Excluir</button>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {scanning && <BarcodeScanner onClose={() => setScanning(false)} onResult={(code) => { setScanning(false); setQ(code) }} />}
      {editing && <EditBatchModal batch={editing} userName={name} onClose={() => setEditing(null)} onSaved={() => { flash('Lote atualizado por ' + name + '.'); load() }} onError={flash} />}
      <Toast msg={toast} />
    </div>
  )
}
