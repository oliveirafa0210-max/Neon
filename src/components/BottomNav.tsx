import { CalendarClock, PackagePlus, Boxes } from 'lucide-react'

export type Tab = 'validades' | 'novo' | 'produtos'

const items: { id: Tab; label: string; icon: typeof CalendarClock }[] = [
  { id: 'validades', label: 'Validades', icon: CalendarClock },
  { id: 'novo', label: 'Novo Lote', icon: PackagePlus },
  { id: 'produtos', label: 'Produtos', icon: Boxes },
]

export default function BottomNav({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:top-0 md:bottom-auto md:border-b md:border-t-0">
      <div className="mx-auto flex max-w-3xl">
        {items.map(({ id, label, icon: Icon }) => {
          const active = tab === id
          return (
            <button key={id} onClick={() => onChange(id)}
              className={`flex flex-1 flex-col items-center gap-1 py-3 text-xs font-semibold transition ${active ? 'text-primary' : 'text-slate-400'}`}>
              <span className={`rounded-2xl px-4 py-1 ${active ? 'bg-primary-light' : ''}`}>
                <Icon size={22} />
              </span>
              {label}
            </button>
          )
        })}
      </div>
    </nav>
  )
}
