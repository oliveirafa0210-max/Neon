import { useState } from 'react'
import { X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { Batch } from '../lib/types'
import { LOCATIONS, UNIT_TYPES } from '../lib/utils'

interface Props {
  batch: Batch
  userName: string
  onSaved: () => void
  onClose: () => void
  onError: (msg: string) => void
}

export default function EditBatchModal({ batch, userName, onSaved, onClose, onError }: Props) {
  const [date, setDate] = useState(batch.expiration_date)
  const [qty, setQty] = useState(String(batch.quantity))
  const [unit, setUnit] = useState(batch.unit_type || UNIT_TYPES[0])
  const [location, setLocation] = useState(batch.location || '')
  const [lot, setLot] = useState(batch.batch_number || '')
  const [saving, setSaving] = useState(false)

  const save = async () => {
    const q = parseInt(qty, 10)
    if (!date) return onError('Informe a data de validade.')
    if (isNaN(q) || q < 1) return onError('A quantidade deve ser pelo menos 1.')
    setSaving(true)
    const { error } = await supabase
      .from('batches')
      .update({
        expiration_date: date,
        quantity: q,
        unit_type: unit,
        location: location || null,
        batch_number: lot || null,
        updated_by: userName,
        updated_at: new Date().toISOString(),
      })
      .eq('id', batch.id)
    setSaving(false)
    if (error) return onError(error.message)
    onSaved()
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 md:items-center">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 md:rounded-3xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-bold">Editar lote</h3>
          <button onClick={onClose} className="rounded-full p-2 hover:bg-slate-100" aria-label="Fechar">
            <X size={20} />
          </button>
        </div>
        <p className="mb-4 text-sm text-slate-500">{batch.products?.name}</p>

        <div className="space-y-4">
          <div>
            <label className="label">Data de validade</label>
            <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div>
            <label className="label">Quantidade</label>
            <input className="input" type="number" inputMode="numeric" min={1} value={qty} onChange={(e) => setQty(e.target.value)} />
          </div>
          <div>
            <label className="label">Tipo</label>
            <div className="grid grid-cols-2 gap-2">
              {UNIT_TYPES.map((u) => (
                <button key={u} type="button" onClick={() => setUnit(u)}
                  className={'rounded-2xl border px-3 py-3 text-sm font-semibold ' + (unit === u ? 'border-primary bg-primary-light text-primary' : 'border-slate-200 bg-white text-slate-600')}>
                  {u}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="label">Localização</label>
            <div className="mb-2 flex flex-wrap gap-2">
              {LOCATIONS.map((l) => (
                <button key={l} type="button" onClick={() => setLocation(l)}
                  className={'rounded-full border px-3 py-1.5 text-xs font-medium ' + (location === l ? 'border-primary bg-primary text-white' : 'border-slate-200 bg-white text-slate-600')}>
                  {l}
                </button>
              ))}
            </div>
            <input className="input" placeholder="Ou digite outra" value={location} onChange={(e) => setLocation(e.target.value)} />
          </div>
          <div>
            <label className="label">Número do lote</label>
            <input className="input" value={lot} onChange={(e) => setLot(e.target.value)} />
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <button onClick={onClose} className="btn-ghost">Cancelar</button>
          <button onClick={save} disabled={saving} className="btn-primary">{saving ? 'Salvando...' : 'Salvar'}</button>
        </div>
      </div>
    </div>
  )
}
