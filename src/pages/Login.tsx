import { useState } from 'react'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { supabase } from '../lib/supabase'

const STORE_CODE = 'NEON2026'
type Mode = 'login' | 'signup'

export default function Login() {
  const [mode, setMode] = useState<Mode>('login')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [storeCode, setStoreCode] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setInfo('')
    setLoading(true)

    if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setError(traduzir(error.message))
    } else {
      if (!fullName.trim()) {
        setLoading(false)
        return setError('Informe seu nome completo.')
      }
      if (storeCode.trim().toUpperCase() !== STORE_CODE) {
        setLoading(false)
        return setError('Código da loja inválido.')
      }
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName.trim() } },
      })
      if (error) {
        setError(traduzir(error.message))
      } else {
        if (data.session && data.user) {
          await supabase.from('profiles').upsert({ id: data.user.id, full_name: fullName.trim() })
        }
        setInfo(data.session ? 'Conta criada com sucesso!' : 'Conta criada! Verifique seu e-mail para confirmar o cadastro.')
      }
    }
    setLoading(false)
  }

  return (
    <div className="flex min-h-full items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center">
          <img src="/logo.png" alt="NEON Distribuidora" className="h-28 w-28 rounded-full shadow-lg" />
          <h1 className="mt-4 text-2xl font-extrabold text-primary">NEON Validade</h1>
          <p className="text-sm text-slate-500">Controle de validade e estoque</p>
        </div>

        <div className="card">
          <div className="mb-5 grid grid-cols-2 rounded-2xl bg-slate-100 p-1">
            {(['login', 'signup'] as Mode[]).map((m) => (
              <button key={m} type="button" onClick={() => { setMode(m); setError(''); setInfo('') }}
                className={`rounded-xl py-2.5 text-sm font-semibold transition ${mode === m ? 'bg-white text-primary shadow' : 'text-slate-500'}`}>
                {m === 'login' ? 'Entrar' : 'Criar Conta'}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="space-y-4">
            {mode === 'signup' && (
              <>
                <div>
                  <label className="label">Nome completo</label>
                  <input className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
                </div>
              </>
            )}
            <div>
              <label className="label">E-mail</label>
              <input className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div>
              <label className="label">Senha</label>
              <div className="relative">
                <input className="input pr-12" type={showPwd ? 'text' : 'password'} minLength={6}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password} onChange={(e) => setPassword(e.target.value)} required />
                <button type="button" onClick={() => setShowPwd(!showPwd)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" aria-label="Mostrar senha">
                  {showPwd ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>
            {mode === 'signup' && (
              <div>
                <label className="label">Código da Loja</label>
                <input className="input uppercase" value={storeCode} onChange={(e) => setStoreCode(e.target.value)} placeholder="Ex.: NEON2026" required />
              </div>
            )}

            {error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</p>}
            {info && <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{info}</p>}

            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading && <Loader2 className="animate-spin" size={20} />}
              {mode === 'login' ? 'Entrar' : 'Criar Conta'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

function traduzir(msg: string): string {
  const m = msg.toLowerCase()
  if (m.includes('invalid login')) return 'E-mail ou senha incorretos.'
  if (m.includes('already registered')) return 'Este e-mail já está cadastrado.'
  if (m.includes('password should be at least')) return 'A senha deve ter pelo menos 6 caracteres.'
  if (m.includes('email not confirmed')) return 'Confirme seu e-mail antes de entrar.'
  return msg
}
