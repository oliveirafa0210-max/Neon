import { useState } from 'react'
import { X } from 'lucide-react'
import { DEFAULT_PRAZOS, savePrazos, type Prazos } from '../lib/utils'

interface Props {
  prazos: Prazos
  onSave: (p: Prazos) => void
  onClose: () => void
}

export default function ConfigModal({ prazos, onSave, onClose }: Props) {
  const [red, setRed] = useState(String(prazos.red))
  const [yellow, setYellow] = useState(String(prazos.yellow))
  const [error, setError] = useState('')

  const save = () => {
    const r = parseInt(red, 10)
    const y = parseInt(yellow, 10)
    if (isNaN(r) || isNaN(y) || r < 0 || y < 0) return setError('Digite números válidos (0 ou mais).')
    if (y <= r) return setError('O prazo amarelo deve ser maior que o vermelho.')
    const p = { red: r, yellow: y }
    savePrazos(p)
    onSave(p)
    onClose()
  }

  const reset = () => {
    setRed(String(DEFAULT_PRAZOS.red))
    setYellow(String(DEFAULT_PRAZOS.yellow))
    setError('')
  }

  const r = parseInt(red, 10) || 0
  const y = parseInt(yellow, 10) || 0

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 md:items-center">
      <div className="w-full max-w-md rounded-t-3xl bg-white p-5 md:rounded-3xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-bold">Prazos de alerta</h3>
          <button onClick={onClose} className="rounded-full p-2 hover:bg-slate-100" aria-label="Fechar">
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="label">🔴 Alerta Vermelho (Urgente) — até X dias</label>
            <input className="input" type="number" inputMode="numeric" min={0} value={red} onChange={(e) => setRed(e.target.value)} />
            <p className="mt-1 text-xs text-slate-500">Vencidos ou vencendo em até {r} dias.</p>
          </div>
          <div>
            <label className="label">🟡 Alerta Amarelo (Atenção / Promoção) — até Y dias</label>
            <input className="input" type="number" inputMode="numeric" min={0} value={yellow} onChange={(e) => setYellow(e.target.value)} />
            <p className="mt-1 text-xs text-slate-500">Vencendo entre {r + 1} e {y} dias.</p>
          </div>
          <div className="rounded-2xl bg-emerald-50 p-3 text-sm text-emerald-700">
            🟢 Prazo Bom: acima de {y} dias.
          </div>
        </div>

        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

        <div className="mt-5 grid grid-cols-2 gap-3">
          <button onClick={reset} className="btn-ghost">Restaurar padrão</button>
          <button onClick={save} className="btn-primary">Salvar</button>
        </div>
      </div>
    </div>
  )
}
