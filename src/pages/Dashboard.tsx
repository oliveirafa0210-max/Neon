import { useEffect, useMemo, useState } from 'react'
import { Camera, Minus, Pencil, Plus, Search, Trash2, MessageCircle, MapPin, Hash, PackagePlus } from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { Batch, Status } from '../lib/types'
import { daysUntil, daysLabel, fmtDate, STATUS_STYLE, statusOf, type Prazos } from '../lib/utils'
import BarcodeScanner from '../components/BarcodeScanner'
import EditBatchModal from '../components/EditBatchModal'
import Toast from '../components/Toast'

type Filter = 'all' | Status

interface Props {
  name: string
  prazos: Prazos
  onNew: () => void
  onOpenConfig: () => void
}

export default function Dashboard({ name, prazos, onNew }: Props) {
  const [batches, setBatches] = useState<Batch[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<Filter>('all')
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
    () =>
      batches.map((b) => {
        const d = daysUntil(b.expiration_date)
        return { b, d, s: statusOf(d, prazos) }
      }),
    [batches, prazos],
  )

  const counts = useMemo(() => {
    const c = { red: 0, yellow: 0, green: 0 }
    rows.forEach((r) => c[r.s]++)
    return c
  }, [rows])

  const filtered = rows.filter((r) => {
    if (filter !== 'all' && r.s !== filter) return false
    if (!q.trim()) return true
    const term = q.trim().toLowerCase()
    return (r.b.products?.name ?? '').toLowerCase().includes(term) || (r.b.products?.barcode ?? '').includes(q.trim())
  })

  const baixa = async (b: Batch) => {
    const nq = b.quantity - 1
    const res =
      nq <= 0
        ? await supabase.from('batches').delete().eq('id', b.id)
        : await supabase.from('batches').update({ quantity: nq }).eq('id', b.id)
    if (res.error) return flash(res.error.message)
    flash(nq <= 0 ? 'Último item baixado. Lote removido.' : 'Baixa de 1 registrada.')
    load()
  }

  const excluir = async (b: Batch) => {
    if (!confirm(`Excluir o lote de ${b.products?.name}?`)) return
    const { error } = await supabase.from('batches').delete().eq('id', b.id)
    if (error) return flash(error.message)
    flash('Lote excluído.')
    load()
  }

  const promo = (b: Batch) => {
    const txt =
      `🔥 *PROMOÇÃO NEON DISTRIBUIDORA* 🔥\n\n` +
      `*${b.products?.name ?? ''}*\n` +
      `Quantidade disponível: ${b.quantity} ${b.unit_type}\n` +
      `Validade: ${fmtDate(b.expiration_date)}\n\n` +
      `Garanta já o seu! Estoque limitado. 📦`
    navigator.clipboard?.writeText(txt).catch(() => {})
    window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`, '_blank')
    flash('Texto da promoção copiado.')
  }

  const cards: { key: Filter; label: string; count: number; cls: string }[] = [
    { key: 'red', label: '🔴 Urgente', count: counts.red, cls: 'border-red-200 bg-red-50 text-red-700' },
    { key: 'yellow', label: '🟡 Atenção / Promoção', count: counts.yellow, cls: 'border-amber-200 bg-amber-50 text-amber-700' },
    { key: 'green', label: '🟢 Prazo Bom', count: counts.green, cls: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  ]

  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 pb-28 pt-4 md:pb-8 md:pt-24">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-slate-800">Olá, {name.split(' ')[0]}!</h2>
          <p className="text-sm text-slate-500">
            Alertas: vermelho até {prazos.red} dias · amarelo até {prazos.yellow} dias
          </p>
        </div>
      </div>

      <button onClick={onNew} className="btn-primary w-full">
        <PackagePlus size={22} /> + Cadastrar Validade / Lote
      </button>

      <div className="grid grid-cols-3 gap-2">
        {cards.map((c) => (
          <button key={c.key} onClick={() => setFilter(filter === c.key ? 'all' : c.key)}
            className={`rounded-2xl border p-3 text-left transition ${c.cls} ${filter === c.key ? 'ring-2 ring-primary' : ''}`}>
            <div className="text-2xl font-extrabold">{c.count}</div>
            <div className="text-[11px] font-semibold leading-tight">{c.label}</div>
          </button>
        ))}
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input className="input pl-10" placeholder="Buscar por nome ou código" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <button onClick={() => setScanning(true)} className="btn-ghost px-4" aria-label="Ler código com câmera">
          <Camera size={20} />
        </button>
      </div>

      {filter !== 'all' && (
        <button onClick={() => setFilter('all')} className="text-sm font-semibold text-primary">
          Mostrar todos ✕
        </button>
      )}

      {loading ? (
        <p className="py-10 text-center text-slate-400">Carregando...</p>
      ) : filtered.length === 0 ? (
        <div className="card py-10 text-center text-slate-400">Nenhum lote encontrado.</div>
      ) : (
        <ul className="space-y-3">
          {filtered.map(({ b, d, s }) => {
            const st = STATUS_STYLE[s]
            return (
              <li key={b.id} className={`card border-l-4 ${st.bar}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate font-bold text-slate-800">{b.products?.name}</h3>
                    <p className="text-xs text-slate-500">{b.products?.category || 'Sem categoria'}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${st.chip}`}>{st.label}</span>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                  <div className="rounded-xl bg-slate-50 p-2">
                    <div className="text-[11px] text-slate-400">Quantidade</div>
                    <div className="font-semibold">{b.quantity} {b.unit_type}</div>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-2">
                    <div className="text-[11px] text-slate-400">Validade</div>
                    <div className="font-semibold">{fmtDate(b.expiration_date)}</div>
                    <div className={`text-xs font-semibold ${d < 0 ? 'text-red-600' : 'text-slate-500'}`}>{daysLabel(d)}</div>
                  </div>
                  <div className="flex items-center gap-1 text-slate-600"><MapPin size={14} />{b.location || '—'}</div>
                  <div className="flex items-center gap-1 text-slate-600"><Hash size={14} />Lote: {b.batch_number || '—'}</div>
                </div>
                <p className="mt-2 text-xs text-slate-400">Cadastrado por {b.created_by || '—'}</p>

                <div className="mt-3 grid grid-cols-3 gap-2">
                  <button onClick={() => baixa(b)} className="btn-primary !py-3 !text-sm"><Minus size={16} /> Dar Baixa (-1)</button>
                  <button onClick={() => setEditing(b)} className="btn-ghost !py-3 !text-sm"><Pencil size={16} /> Editar Lote</button>
                  <button onClick={() => excluir(b)} className="btn-danger !py-3 !text-sm"><Trash2 size={16} /> Zerar/Excluir</button>
                </div>
                {(s === 'red' || s === 'yellow') && (
                  <button onClick={() => promo(b)} className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-3 text-sm font-semibold text-white active:scale-[0.98]">
                    <MessageCircle size={16} /> Copiar Promoção WhatsApp
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {scanning && (
        <BarcodeScanner
          onClose={() => setScanning(false)}
          onResult={(code) => {
            setScanning(false)
            setQ(code)
          }}
        />
      )}
      {editing && (
        <EditBatchModal batch={editing} onClose={() => setEditing(null)} onSaved={() => { flash('Lote atualizado.'); load() }} onError={flash} />
      )}
      <Toast msg={toast} />
    </div>
  )
}
