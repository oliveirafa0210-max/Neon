export default function Toast({ msg }: { msg: string }) {
  if (!msg) return null
  return (
    <div className="fixed inset-x-4 bottom-24 z-[60] mx-auto max-w-md rounded-2xl bg-slate-900 px-4 py-3 text-center text-sm text-white shadow-lg md:bottom-6">
      {msg}
    </div>
  )
}
