import { useEffect, useMemo, useState } from 'react'
import { Camera, Pencil, PackagePlus, Search, Trash2, X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { Category, Product } from '../lib/types'
import BarcodeScanner from '../components/BarcodeScanner'

interface Props {
  onNewBatch: (p: Product) => void
  onFlash: (msg: string) => void
}

export default function Products({ onNewBatch, onFlash }: Props) {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [scanning, setScanning] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [page, setPage] = useState(1)
  const PER_PAGE = 20

  const load = async () => {
    const [p, c] = await Promise.all([
      supabase.from('products').select('*').order('name'),
      supabase.from('categories').select('*').order('name'),
    ])
    if (p.error) onFlash(p.error.message)
    setProducts((p.data as Product[]) ?? [])
    setCategories((c.data as Category[]) ?? [])
  }

  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase()
    return products.filter((p) => {
      if (cat && p.category !== cat) return false
      if (!term) return true
      return p.name.toLowerCase().includes(term) || (p.barcode ?? '').includes(q.trim())
    })
  }, [products, q, cat])

  useEffect(() => setPage(1), [q, cat])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE))
  const pageItems = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE)

  const excluir = async (p: Product) => {
    if (!confirm(`Excluir o produto "${p.name}"? Isso só é possível se não houver lotes vinculados.`)) return
    const { error } = await supabase.from('products').delete().eq('id', p.id)
    if (error) return onFlash('Não foi possível excluir: ' + error.message)
    onFlash('Produto excluído.')
    load()
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4 px-4 pb-28 pt-4 md:pb-8 md:pt-24">
      <h2 className="text-xl font-extrabold text-slate-800">Catálogo de Produtos</h2>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input className="input pl-10" placeholder="Nome ou código de barras" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <button onClick={() => setScanning(true)} className="btn-primary shrink-0 !px-4" aria-label="Ler código">
          <Camera size={20} />
        </button>
      </div>

      <select className="input" value={cat} onChange={(e) => setCat(e.target.value)}>
        <option value="">Todas as categorias</option>
        {categories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
      </select>

      <p className="text-sm text-slate-500">{filtered.length} produto(s)</p>

      <ul className="space-y-3">
        {pageItems.map((p) => (
          <li key={p.id} className="card flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h3 className="truncate font-bold">{p.name}</h3>
              <p className="text-xs text-slate-500">{p.category || 'Sem categoria'} · {p.barcode || 'sem código'}</p>
            </div>
            <div className="flex shrink-0 gap-2">
              <button onClick={() => onNewBatch(p)} className="btn-primary !p-3" aria-label="Novo lote"><PackagePlus size={18} /></button>
              <button onClick={() => setEditing(p)} className="btn-ghost !p-3" aria-label="Editar"><Pencil size={18} /></button>
              <button onClick={() => excluir(p)} className="btn-danger !p-3" aria-label="Excluir"><Trash2 size={18} /></button>
            </div>
          </li>
        ))}
      </ul>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <button className="btn-ghost" disabled={page === 1} onClick={() => setPage(page - 1)}>Anterior</button>
          <span className="text-sm text-slate-500">{page} / {totalPages}</span>
          <button className="btn-ghost" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Próxima</button>
        </div>
      )}

      {scanning && <BarcodeScanner onClose={() => setScanning(false)} onResult={(code) => { setScanning(false); setQ(code) }} />}
      {editing && (
        <ProductEditModal product={editing} categories={categories} onClose={() => setEditing(null)}
          onSaved={() => { onFlash('Produto atualizado.'); load() }} onFlash={onFlash} />
      )}
    </div>
  )
}

function ProductEditModal({ product, categories, onClose, onSaved, onFlash }: {
  product: Product; categories: Category[]; onClose: () => void; onSaved: () => void; onFlash: (m: string) => void
}) {
  const [name, setName] = useState(product.name)
  const [barcode, setBarcode] = useState(product.barcode ?? '')
  const [category, setCategory] = useState(product.category ?? '')
  const [scan, setScan] = useState(false)

  const save = async () => {
    if (!name.trim()) return onFlash('Informe o nome.')
    const { error } = await supabase
      .from('products')
      .update({ name: name.trim(), barcode: barcode.trim() || null, category: category || null })
      .eq('id', product.id)
    if (error) return onFlash(error.message)
    onSaved()
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 md:items-center">
      <div className="w-full max-w-md rounded-t-3xl bg-white p-5 md:rounded-3xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-bold">Editar produto</h3>
          <button onClick={onClose} className="rounded-full p-2 hover:bg-slate-100" aria-label="Fechar"><X size={20} /></button>
        </div>
        <div className="space-y-4">
          <div>
            <label className="label">Nome</label>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="label">Código de barras</label>
            <div className="flex gap-2">
              <input className="input" value={barcode} onChange={(e) => setBarcode(e.target.value)} />
              <button type="button" onClick={() => setScan(true)} className="btn-primary shrink-0 !px-4"><Camera size={18} /></button>
            </div>
          </div>
          <div>
            <label className="label">Categoria</label>
            <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">Sem categoria</option>
              {categories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
            </select>
          </div>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button onClick={onClose} className="btn-ghost">Cancelar</button>
          <button onClick={save} className="btn-primary">Salvar</button>
        </div>
        {scan && <BarcodeScanner onClose={() => setScan(false)} onResult={(c) => { setScan(false); setBarcode(c) }} />}
      </div>
    </div>
  )
}
