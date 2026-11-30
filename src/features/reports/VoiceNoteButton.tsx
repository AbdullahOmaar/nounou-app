import { useState } from 'react'
import { Mic } from 'lucide-react'
import { useT } from '../../i18n'

interface SpeechRecognitionLike {
  lang: string
  interimResults: boolean
  start: () => void
  stop: () => void
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onend: (() => void) | null
  onerror: (() => void) | null
}

/** إدخال صوتي للملحوظة (4.1): Web Speech حيثما توفر — يختفي بصمت عند غيابه */
export function VoiceNoteButton({ onText }: { onText: (txt: string) => void }) {
  const t = useT()
  const [listening, setListening] = useState(false)
  const Ctor = (
    window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike
      webkitSpeechRecognition?: new () => SpeechRecognitionLike
    }
  )
  const Impl = Ctor.SpeechRecognition ?? Ctor.webkitSpeechRecognition
  if (!Impl) return null
  const toggle = () => {
    if (listening) return
    const rec = new Impl()
    rec.lang = 'ar-EG'
    rec.interimResults = false
    rec.onresult = (e) => {
      const txt = e.results[0]?.[0]?.transcript ?? ''
      if (txt) onText(txt)
    }
    rec.onend = () => setListening(false)
    rec.onerror = () => setListening(false)
    setListening(true)
    rec.start()
  }
  return (
    <button
      type="button"
      onClick={toggle}
      className="type-badge text-primary mt-1 inline-flex items-center gap-1"
    >
      <Mic size={14} />
      {listening ? t('reports.voiceListening') : t('reports.voiceNote')}
    </button>
  )
}
