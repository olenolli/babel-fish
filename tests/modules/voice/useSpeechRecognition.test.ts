import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useSpeechRecognition } from '@/modules/voice/useSpeechRecognition'

describe('useSpeechRecognition', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('is supported for en-US', () => {
    const { supportedFor } = useSpeechRecognition()
    expect(supportedFor('en-US')).toBe(true)
  })

  it('is supported for fi-FI', () => {
    const { supportedFor } = useSpeechRecognition()
    expect(supportedFor('fi-FI')).toBe(true)
  })

  it('is NOT supported for et-EE', () => {
    const { supportedFor } = useSpeechRecognition()
    expect(supportedFor('et-EE')).toBe(false)
  })

  it('is supported for de-DE', () => {
    const { supportedFor } = useSpeechRecognition()
    expect(supportedFor('de-DE')).toBe(true)
  })

  it('is supported for pt-BR', () => {
    const { supportedFor } = useSpeechRecognition()
    expect(supportedFor('pt-BR')).toBe(true)
  })

  it('starts not listening', () => {
    const { listening } = useSpeechRecognition()
    expect(listening.value).toBe(false)
  })

  it('sets listening to true on start', () => {
    const { start, listening } = useSpeechRecognition()
    start('en-US')
    expect(listening.value).toBe(true)
  })

  it('sets listening to false on stop', () => {
    const { start, stop, listening } = useSpeechRecognition()
    start('en-US')
    stop()
    expect(listening.value).toBe(false)
  })

  it('returns empty transcript initially', () => {
    const { transcript } = useSpeechRecognition()
    expect(transcript.value).toBe('')
  })

  it('does not start if lang is unsupported', () => {
    const { start, listening } = useSpeechRecognition()
    start('et-EE')
    expect(listening.value).toBe(false)
  })
})
