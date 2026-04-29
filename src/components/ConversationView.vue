<template>
  <section class="conversation" aria-label="Conversation transcript" aria-live="polite">
    <div v-if="turns.length === 0" class="empty-state">
      <p>Start speaking or typing to translate.</p>
    </div>

    <ul ref="listRef" class="turns-list">
      <li v-for="turn in turns" :key="turn.id" class="turn-card">
        <div class="turn-input">
          <span class="lang-badge">{{ LANGUAGE_NAMES[turn.sourceLang] }}</span>
          <span class="turn-text">{{ turn.input }}</span>
        </div>
        <div class="turn-arrow" aria-hidden="true">↓</div>
        <div class="turn-output">
          <span class="lang-badge">{{ LANGUAGE_NAMES[turn.targetLang] }}</span>
          <span class="turn-text">{{ turn.output }}</span>
        </div>
      </li>
    </ul>

    <div v-if="errorMessage" class="error-toast" role="alert">
      {{ errorMessage }}
      <button class="dismiss" aria-label="Dismiss error" @click="errorMessage = ''">✕</button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { ref, watch, nextTick } from 'vue'
import { storeToRefs } from 'pinia'
import { useConversationStore } from '@/modules/conversation/store'
import { LANGUAGE_NAMES } from '@/types'

const props = defineProps<{ errorMessage?: string }>()
const emit = defineEmits<{ 'update:errorMessage': [v: string] }>()

const errorMessage = ref(props.errorMessage ?? '')
watch(
  () => props.errorMessage,
  (v) => {
    errorMessage.value = v ?? ''
  },
)
watch(errorMessage, (v) => emit('update:errorMessage', v))

const conversation = useConversationStore()
const { turns } = storeToRefs(conversation)

const listRef = ref<HTMLUListElement | null>(null)

watch(turns, async () => {
  await nextTick()
  if (listRef.value) {
    listRef.value.scrollTop = listRef.value.scrollHeight
  }
})
</script>

<style scoped>
.conversation {
  flex: 1;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  position: relative;
}

.empty-state {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--fg-secondary);
  font-size: var(--font-base);
  padding: 24px;
  text-align: center;
}

.turns-list {
  flex: 1;
  overflow-y: auto;
  list-style: none;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.turn-card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.turn-input,
.turn-output {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.lang-badge {
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--fg-secondary);
}

.turn-text {
  font-size: var(--font-transcript);
  line-height: 1.4;
}

.turn-arrow {
  font-size: 18px;
  color: var(--accent);
  text-align: center;
}

.error-toast {
  position: absolute;
  bottom: 12px;
  left: 12px;
  right: 12px;
  background: var(--err);
  color: #fff;
  border-radius: var(--radius);
  padding: 12px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: var(--font-base);
  gap: 12px;
}

.dismiss {
  color: #fff;
  font-size: 18px;
  min-width: 32px;
  min-height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.2);
}
</style>
