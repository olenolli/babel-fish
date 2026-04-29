<template>
  <div v-if="isVisible" class="mic-area">
    <button
      class="mic-lang-toggle"
      :aria-label="`Listening for ${currentLangName} — tap to switch`"
      @click="toggleMicLang"
    >
      {{ currentLangName }} ⇄
    </button>
    <button
      class="mic-btn"
      :class="{ listening: isListening }"
      :aria-label="isListening ? 'Recording — release to translate' : 'Hold to speak'"
      :aria-pressed="isListening"
      @pointerdown.prevent="onPointerDown"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
    >
      <span aria-hidden="true">{{ isListening ? '⏹' : '🎙' }}</span>
      {{ isListening ? 'Release to translate' : 'Hold to speak' }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useSettingsStore } from '@/modules/settings/store'
import { useConversationStore } from '@/modules/conversation/store'
import { useSpeechRecognition } from '@/modules/voice/useSpeechRecognition'
import { useSpeechSynthesis } from '@/modules/voice/useSpeechSynthesis'
import { translate } from '@/modules/llm/translator'
import { BCP47_FOR, LANGUAGE_NAMES } from '@/types'

const emit = defineEmits<{ error: [message: string] }>()

const settings = useSettingsStore()
const conversation = useConversationStore()
const { langA, langB, speakAloud } = storeToRefs(settings)

const { supportedFor: sttSupported, start, stop, listening, transcript } = useSpeechRecognition()
const { speak } = useSpeechSynthesis()

const isListening = listening
const micSide = ref<'a' | 'b'>('a')

const isVisible = computed(
  () => sttSupported(BCP47_FOR[langA.value]) && sttSupported(BCP47_FOR[langB.value]),
)

const currentLang = computed(() => (micSide.value === 'a' ? langA.value : langB.value))
const currentLangName = computed(() => LANGUAGE_NAMES[currentLang.value])

function toggleMicLang() {
  micSide.value = micSide.value === 'a' ? 'b' : 'a'
}

function onPointerDown(e: PointerEvent) {
  ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
  start(BCP47_FOR[currentLang.value])
}

async function onPointerUp() {
  stop()
  const text = transcript.value.trim()
  if (!text) return

  try {
    const turn = await translate(text, 'voice')
    conversation.addTurn(turn)
    if (speakAloud.value) {
      speak(turn.output, BCP47_FOR[turn.targetLang])
    }
  } catch (err) {
    emit('error', (err as Error).message)
  }
}
</script>

<style scoped>
.mic-area {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.mic-lang-toggle {
  align-self: flex-end;
  font-size: 14px;
  padding: 4px 12px;
  min-height: 32px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--bg-input);
  color: var(--fg-secondary);
}

.mic-lang-toggle:hover {
  border-color: var(--accent);
  color: var(--accent);
}

.mic-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  min-height: var(--tap-min);
  background: var(--accent);
  color: var(--accent-fg);
  border-radius: var(--radius);
  font-size: var(--font-base);
  font-weight: 600;
  padding: 12px 20px;
  user-select: none;
  touch-action: none;
  transition: background 0.15s;
}

.mic-btn.listening {
  background: var(--err);
}

.mic-btn:hover:not(.listening) {
  filter: brightness(1.1);
}
</style>
