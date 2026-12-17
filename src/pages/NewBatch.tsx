import { useEffect, useState } from 'react'
import { Camera, Minus, Plus, Check } from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { Category, Product } from '../lib/types'
import { LOCATIONS, UNIT_TYPES } from '../lib/utils'
import { useAuth } from '../context/AuthContext'
import BarcodeScanner from '../components/BarcodeScanner'

interface Props {
  initialProduct: Product | null
  onSaved: () => void
  onFlash: (msg: string) => void
}

export default function NewBatch({ initialProduct, onSaved, onFlash }: Props) {
  const { name: userName } = useAuth()
  const [categories, setCategories] = useState<Category[]>([])
  const [productId, setProductId] = useState<string | null>(initialProduct?.id ?? null)
  const [barcode, setBarcode] = useState(initialProduct?.barcode ?? '')
  const [productName, setProductName] = useState(initialProduct?.name ?? '')
  const [category, setCategory] = useState(initialProduct?.category ?? '')
  const [newCat, setNewCat] = useState('')
  const [showNewCat, setShowNewCat] = useState(false)
  const [qty, setQty] = useState(1)
  const [unit, setUnit] = useState(UNIT_TYPES[0])
  const [expiration, setExpiration] = useState('')
  const [lot, setLot] = useState('')
  const [location, setLocation] = useState('')
  const [scanning, setScanning] = useState(false)
  const [lookup, setLookup] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    supabase.from('categories').select('*').order('name').then(({ data }) => setCategories((data as Category[]) ?? []))
  }, [])

  useEffect(() => {
    if (initialProduct) {
      setProductId(initialProduct.id)
      setBarcode(initialProduct.barcode ?? '')
      setProductName(initialProduct.name)
      setCategory(initialProduct.category ?? '')
    }
  }, [initialProduct])

  const lookupBarcode = async (code: string) => {
    const clean = code.trim()
    setBarcode(clean)
    if (!clean) return
    setLookup('Buscando...')
    const { data } = await supabase.from('products').select('*').eq('barcode', clean).maybeSingle()
    if (data) {
      setProductId(data.id)
      setProductName(data.name)
      setCategory(data.category ?? '')
      setLookup('Produto encontrado e preenchido automaticamente.')
    } else {
      setProductId(null)
      setLookup('Produto novo: preencha o nome e a categoria para cadastrá-lo.')
    }
  }

  const addCategory = async () => {
    const n = newCat.trim()
    if (!n) return
    const { data, error } = await supabase.from('categories').insert({ name: n }).select().single()
    if (error) return onFlash(error.message)
    setCategories((c) => [...c, data as Category].sort((a, b) => a.name.localeCompare(b.name)))
    setCategory(n)
    setNewCat('')
    setShowNewCat(false)
  }

  const save = async () => {
    if (!productName.trim()) return onFlash('Informe o nome do produto.')
    if (!expiration) return onFlash('Informe a data de validade.')
    if (qty < 1) return onFlash('A quantidade deve ser pelo menos 1.')
    setSaving(true)

    let pid = productId
    if (!pid) {
      const { data, error } = await supabase
        .from('products')
        .insert({ name: productName.trim(), barcode: barcode.trim() || null, category: category || null })
        .select()
        .single()
      if (error) {
        setSaving(false)
        return onFlash(error.message)
      }
      pid = data.id
    }

    const { error } = await supabase.from('batches').insert({
      product_id: pid,
      quantity: qty,
      unit_type: unit,
      expiration_date: expiration,
      batch_number: lot.trim() || null,
      location: location || null,
      created_by: userName || null,
    })
    setSaving(false)
    if (error) return onFlash(error.message)

    onFlash('Lote cadastrado com sucesso!')
    setProductId(null); setBarcode(''); setProductName(''); setCategory('')
    setQty(1); setExpiration(''); setLot(''); setLocation(''); setLookup('')
    onSaved()
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 pb-28 pt-4 md:pb-8 md:pt-24">
      <h2 className="text-xl font-extrabold text-slate-800">Novo Lote / Cadastro</h2>

      <section className="card space-y-4">
        <div>
          <label className="label">Código de Barras</label>
          <div className="flex gap-2">
            <input className="input" inputMode="numeric" value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              onBlur={(e) => e.target.value && lookupBarcode(e.target.value)} placeholder="Digite ou leia" />
            <button type="button" onClick={() => setScanning(true)} className="btn-primary shrink-0 !px-4">
              <Camera size={20} />
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-500">📷 Ler com a Câmera</p>
          {lookup && <p className="mt-1 text-xs font-medium text-primary">{lookup}</p>}
        </div>

        <div>
          <label className="label">Nome do produto</label>
          <input className="input" value={productName} onChange={(e) => setProductName(e.target.value)} />
        </div>

        <div>
          <label className="label">Categoria</label>
          <div className="flex gap-2">
            <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">Selecione...</option>
              {categories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
            </select>
            <button type="button" onClick={() => setShowNewCat(!showNewCat)} className="btn-ghost shrink-0 !px-4 whitespace-nowrap">+ Nova</button>
          </div>
          {showNewCat && (
            <div className="mt-2 flex gap-2">
              <input className="input" placeholder="Nome da categoria" value={newCat} onChange={(e) => setNewCat(e.target.value)} />
              <button type="button" onClick={addCategory} className="btn-primary shrink-0 !px-4"><Check size={18} /></button>
            </div>
          )}
        </div>
      </section>

      <section className="card space-y-4">
        <div>
          <label className="label">Localização</label>
          <div className="mb-2 grid grid-cols-2 gap-2">
            {LOCATIONS.map((l) => (
              <button key={l} type="button" onClick={() => setLocation(l)}
                className={`rounded-2xl border px-3 py-3 text-sm font-semibold ${location === l ? 'border-primary bg-primary text-white' : 'border-slate-200 bg-white text-slate-600'}`}>
                {l}
              </button>
            ))}
          </div>
          <input className="input" placeholder="Outro local (campo livre)" value={location} onChange={(e) => setLocation(e.target.value)} />
        </div>

        <div>
          <label className="label">Quantidade</label>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setQty(Math.max(1, qty - 1))} className="btn-ghost !h-14 !w-14 shrink-0 !p-0"><Minus /></button>
            <input className="input text-center text-xl font-bold" type="number" inputMode="numeric" min={1} value={qty}
              onChange={(e) => setQty(Math.max(0, parseInt(e.target.value, 10) || 0))} />
            <button type="button" onClick={() => setQty(qty + 1)} className="btn-ghost !h-14 !w-14 shrink-0 !p-0"><Plus /></button>
          </div>
        </div>

        <div>
          <label className="label">Tipo</label>
          <div className="grid grid-cols-2 gap-2">
            {UNIT_TYPES.map((u) => (
              <button key={u} type="button" onClick={() => setUnit(u)}
                className={`rounded-2xl border px-3 py-3 text-sm font-semibold ${unit === u ? 'border-primary bg-primary-light text-primary' : 'border-slate-200 bg-white text-slate-600'}`}>
                {u}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Data de Validade</label>
            <input className="input" type="date" value={expiration} onChange={(e) => setExpiration(e.target.value)} />
          </div>
          <div>
            <label className="label">Lote (opcional)</label>
            <input className="input" value={lot} onChange={(e) => setLot(e.target.value)} />
          </div>
        </div>
      </section>

      <button onClick={save} disabled={saving} className="btn-primary w-full !py-5 !text-lg">
        {saving ? 'Salvando...' : 'Salvar Lote'}
      </button>

      {scanning && (
        <BarcodeScanner onClose={() => setScanning(false)} onResult={(code) => { setScanning(false); lookupBarcode(code) }} />
      )}
    </div>
  )
}
