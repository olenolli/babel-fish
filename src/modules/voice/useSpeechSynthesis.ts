import { ref } from 'vue'
import type { BCP47 } from '@/types'

export function useSpeechSynthesis() {
  const speaking = ref(false)

  function supportedFor(lang: BCP47): boolean {
    if (typeof window === 'undefined' || !window.speechSynthesis) return false
    const voices = window.speechSynthesis.getVoices()
    const prefix = lang.split('-')[0]!
    return voices.some((v) => v.lang === lang || v.lang.startsWith(prefix + '-'))
  }

  function speak(text: string, lang: BCP47) {
    if (typeof window === 'undefined' || !window.speechSynthesis) return

    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = lang

    utterance.onstart = () => {
      speaking.value = true
    }
    utterance.onend = () => {
      speaking.value = false
    }
    utterance.onerror = () => {
      speaking.value = false
    }

    window.speechSynthesis.speak(utterance)
  }

  function cancel() {
    window.speechSynthesis?.cancel()
    speaking.value = false
  }

  return { supportedFor, speak, cancel, speaking }
}
