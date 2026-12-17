import { useState } from 'react'
import { Settings, LogOut } from 'lucide-react'
import { useAuth } from './context/AuthContext'
import { supabase } from './lib/supabase'
import type { Product } from './lib/types'
import { loadPrazos, type Prazos } from './lib/utils'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import NewBatch from './pages/NewBatch'
import Products from './pages/Products'
import BottomNav, { type Tab } from './components/BottomNav'
import ConfigModal from './components/ConfigModal'
import Toast from './components/Toast'
import { useEffect } from 'react'

export default function App() {
  const { session, name, loading, signOut } = useAuth()
  const [tab, setTab] = useState<Tab>('validades')
  const [prazos, setPrazos] = useState<Prazos>(loadPrazos)
  const [showConfig, setShowConfig] = useState(false)
  const [prefill, setPrefill] = useState<Product | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const [toast, setToast] = useState('')

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 2800)
    return () => clearTimeout(t)
  }, [toast])

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <img src="/logo.png" alt="" className="h-20 w-20 animate-pulse rounded-full" />
      </div>
    )
  }

  if (!session) return <Login />

  const goNewBatch = (p: Product | null) => {
    setPrefill(p)
    setTab('novo')
  }

  return (
    <div className="min-h-full">
      <header className="fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-3 bg-primary px-4 py-3 text-white shadow-md md:top-0 md:h-16">
        <div className="flex items-center gap-2">
          <img src="/logo.png" alt="" className="h-9 w-9 rounded-full bg-white" />
          <span className="font-extrabold tracking-wide">NEON Validade</span>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => setShowConfig(true)} className="flex items-center gap-1 rounded-xl bg-white/15 px-3 py-2 text-sm font-semibold active:scale-95" aria-label="Prazos / Config">
            <Settings size={18} /> <span className="hidden sm:inline">Prazos / Config</span>
          </button>
          <button onClick={() => signOut()} className="rounded-xl bg-white/15 p-2 active:scale-95" aria-label="Sair">
            <LogOut size={18} />
          </button>
        </div>
      </header>

      <div className="pt-16 md:pt-16">
        {tab === 'validades' && (
          <Dashboard
            key={refreshKey}
            name={name}
            prazos={prazos}
            onNew={() => goNewBatch(null)}
            onOpenConfig={() => setShowConfig(true)}
          />
        )}
        {tab === 'novo' && (
          <NewBatch
            initialProduct={prefill}
            onFlash={setToast}
            onSaved={() => {
              setPrefill(null)
              setRefreshKey((k) => k + 1)
              setTab('validades')
            }}
          />
        )}
        {tab === 'produtos' && <Products onNewBatch={goNewBatch} onFlash={setToast} />}
      </div>

      <BottomNav tab={tab} onChange={(t) => { if (t !== 'novo') setPrefill(null); setTab(t) }} />

      {showConfig && <ConfigModal prazos={prazos} onSave={setPrazos} onClose={() => setShowConfig(false)} />}
      <Toast msg={toast} />
    </div>
  )
}
