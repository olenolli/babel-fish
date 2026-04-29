import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useSpeechSynthesis } from '@/modules/voice/useSpeechSynthesis'

describe('useSpeechSynthesis', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Reset speaking state
    Object.defineProperty(window.speechSynthesis, 'speaking', { value: false, writable: true })
  })

  it('starts not speaking', () => {
    const { speaking } = useSpeechSynthesis()
    expect(speaking.value).toBe(false)
  })

  it('calls speechSynthesis.speak with correct lang', () => {
    const { speak } = useSpeechSynthesis()
    speak('Hello', 'en-US')
    expect(window.speechSynthesis.speak).toHaveBeenCalledOnce()
    const utterance = (window.speechSynthesis.speak as ReturnType<typeof vi.fn>).mock.calls[0]?.[0]
    expect(utterance.lang).toBe('en-US')
    expect(utterance.text).toBe('Hello')
  })

  it('cancel() calls speechSynthesis.cancel', () => {
    const { cancel } = useSpeechSynthesis()
    cancel()
    expect(window.speechSynthesis.cancel).toHaveBeenCalledOnce()
  })

  it('supportedFor en-US returns true when voices include en-US', () => {
    vi.mocked(window.speechSynthesis.getVoices).mockReturnValue([
      { lang: 'en-US', name: 'Google US English' } as SpeechSynthesisVoice,
    ])
    const { supportedFor } = useSpeechSynthesis()
    expect(supportedFor('en-US')).toBe(true)
  })

  it('supportedFor returns false when no matching voice', () => {
    vi.mocked(window.speechSynthesis.getVoices).mockReturnValue([
      { lang: 'en-US', name: 'Google US English' } as SpeechSynthesisVoice,
    ])
    const { supportedFor } = useSpeechSynthesis()
    expect(supportedFor('et-EE')).toBe(false)
  })
})
