<template>
  <form class="text-input" aria-label="Text input" @submit.prevent="onSubmit">
    <input
      v-model="text"
      type="text"
      :placeholder="`Type in ${LANGUAGE_NAMES[langA]} or ${LANGUAGE_NAMES[langB]}…`"
      class="input-field"
      :aria-label="`Type in ${LANGUAGE_NAMES[langA]} or ${LANGUAGE_NAMES[langB]}`"
      :disabled="submitting"
    />
    <button
      type="submit"
      class="send-btn"
      :disabled="!text.trim() || submitting"
      aria-label="Translate"
    >
      →
    </button>
  </form>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useSettingsStore } from '@/modules/settings/store'
import { useConversationStore } from '@/modules/conversation/store'
import { useSpeechSynthesis } from '@/modules/voice/useSpeechSynthesis'
import { translate } from '@/modules/llm/translator'
import { LANGUAGE_NAMES, BCP47_FOR } from '@/types'

const emit = defineEmits<{ error: [message: string] }>()

const settings = useSettingsStore()
const conversation = useConversationStore()
const { langA, langB, speakAloud } = storeToRefs(settings)
const { speak } = useSpeechSynthesis()

const text = ref('')
const submitting = ref(false)

async function onSubmit() {
  const trimmed = text.value.trim()
  if (!trimmed) return

  submitting.value = true
  try {
    const turn = await translate(trimmed, 'text')
    text.value = ''
    conversation.addTurn(turn)
    if (speakAloud.value) {
      speak(turn.output, BCP47_FOR[turn.targetLang])
    }
  } catch (err) {
    emit('error', (err as Error).message)
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.text-input {
  display: flex;
  gap: var(--gap);
  padding: var(--gap);
  background: var(--bg-card);
  border-top: 1px solid var(--border);
}

.input-field {
  flex: 1;
  min-height: var(--tap-min);
  padding: 8px 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--bg-input);
  font-size: var(--font-base);
}

.input-field:focus {
  outline: 3px solid var(--accent);
  outline-offset: 2px;
  border-color: var(--accent);
}

.send-btn {
  min-width: var(--tap-min);
  min-height: var(--tap-min);
  background: var(--accent);
  color: var(--accent-fg);
  border-radius: var(--radius);
  font-size: 22px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.send-btn:disabled {
  opacity: 0.4;
  cursor: default;
}
</style>
