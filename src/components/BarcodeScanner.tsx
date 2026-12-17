import { useEffect, useState } from 'react'
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode'
import { X } from 'lucide-react'

interface Props {
  onResult: (code: string) => void
  onClose: () => void
}

export default function BarcodeScanner({ onResult, onClose }: Props) {
  const [err, setErr] = useState('')

  useEffect(() => {
    const scanner = new Html5Qrcode('neon-reader', {
      formatsToSupport: [
        Html5QrcodeSupportedFormats.EAN_13,
        Html5QrcodeSupportedFormats.EAN_8,
        Html5QrcodeSupportedFormats.UPC_A,
        Html5QrcodeSupportedFormats.CODE_128,
      ],
      verbose: false,
    })
    let done = false

    scanner
      .start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 260, height: 140 } },
        (text) => {
          if (done) return
          done = true
          scanner
            .stop()
            .catch(() => {})
            .finally(() => onResult(text))
        },
        () => {},
      )
      .catch(() => setErr('Não foi possível acessar a câmera. Verifique a permissão do navegador.'))

    return () => {
      done = true
      if (scanner.isScanning) scanner.stop().catch(() => {})
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-md rounded-3xl bg-white p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-bold text-slate-800">Aponte para o código de barras</h3>
          <button onClick={onClose} className="rounded-full p-2 hover:bg-slate-100" aria-label="Fechar">
            <X size={20} />
          </button>
        </div>
        <div id="neon-reader" className="overflow-hidden rounded-2xl" />
        {err && <p className="mt-3 text-sm text-red-600">{err}</p>}
      </div>
    </div>
  )
}
