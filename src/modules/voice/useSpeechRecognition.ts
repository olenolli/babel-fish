import { ref } from 'vue'
import type { BCP47 } from '@/types'

// Estonian has no reliable Web Speech API support on any major browser.
const UNSUPPORTED_LANGS: Set<BCP47> = new Set(['et-EE'])

type SpeechRecognitionCtor = typeof SpeechRecognition

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null
  return (
    (window as Window & { SpeechRecognition?: SpeechRecognitionCtor }).SpeechRecognition ??
    (window as Window & { webkitSpeechRecognition?: SpeechRecognitionCtor })
      .webkitSpeechRecognition ??
    null
  )
}

export function useSpeechRecognition() {
  const listening = ref(false)
  const transcript = ref('')
  const error = ref<string | null>(null)

  let recognition: SpeechRecognition | null = null

  function supportedFor(lang: BCP47): boolean {
    if (UNSUPPORTED_LANGS.has(lang)) return false
    return getSpeechRecognitionCtor() !== null
  }

  function start(lang: BCP47) {
    if (!supportedFor(lang)) return

    const Ctor = getSpeechRecognitionCtor()!
    recognition = new Ctor()
    recognition.lang = lang
    recognition.continuous = false
    recognition.interimResults = false

    recognition.onresult = (e: SpeechRecognitionEvent) => {
      const result = e.results[e.results.length - 1]
      if (result?.isFinal) {
        transcript.value = result[0]?.transcript ?? ''
      }
    }

    recognition.onerror = (e: SpeechRecognitionErrorEvent) => {
      error.value = e.error
      listening.value = false
    }

    recognition.onend = () => {
      listening.value = false
    }

    recognition.start()
    listening.value = true
    transcript.value = ''
    error.value = null
  }

  function stop() {
    recognition?.stop()
    listening.value = false
  }

  return { supportedFor, start, stop, listening, transcript, error }
}
