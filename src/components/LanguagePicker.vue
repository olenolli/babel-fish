<template>
  <div class="lang-picker" role="group" aria-label="Language pair">
    <button
      class="lang-btn"
      :aria-label="`Source language: ${LANGUAGE_NAMES[langA]}`"
      @click="openSelect('a')"
    >
      {{ LANGUAGE_NAMES[langA] }}
    </button>

    <button class="swap-btn" aria-label="Swap languages" @click="swap">⇄</button>

    <button
      class="lang-btn"
      :aria-label="`Target language: ${LANGUAGE_NAMES[langB]}`"
      @click="openSelect('b')"
    >
      {{ LANGUAGE_NAMES[langB] }}
    </button>

    <dialog ref="dialogRef" class="lang-dialog" @click.self="closeDialog">
      <div class="lang-options" role="listbox" :aria-label="selectingLabel">
        <button
          v-for="lang in LANGUAGES"
          :key="lang"
          role="option"
          :aria-selected="isSelected(lang)"
          class="lang-option"
          :class="{ selected: isSelected(lang) }"
          @click="selectLang(lang)"
        >
          {{ LANGUAGE_NAMES[lang] }}
        </button>
      </div>
    </dialog>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useSettingsStore } from '@/modules/settings/store'
import { LANGUAGE_NAMES } from '@/types'
import type { Language } from '@/types'

const LANGUAGES: Language[] = ['en', 'fi', 'et', 'de', 'pt']

const store = useSettingsStore()
const { langA, langB } = storeToRefs(store)

const dialogRef = ref<HTMLDialogElement | null>(null)
const selecting = ref<'a' | 'b'>('a')

const selectingLabel = ref('Select language')

function openSelect(side: 'a' | 'b') {
  selecting.value = side
  selectingLabel.value = side === 'a' ? 'Select source language' : 'Select target language'
  dialogRef.value?.showModal()
}

function closeDialog() {
  dialogRef.value?.close()
}

function isSelected(lang: Language) {
  return selecting.value === 'a' ? lang === langA.value : lang === langB.value
}

function selectLang(lang: Language) {
  try {
    if (selecting.value === 'a') {
      store.setLanguagePair(lang, langB.value)
    } else {
      store.setLanguagePair(langA.value, lang)
    }
  } catch {
    // same language selected — ignore
  }
  closeDialog()
}

function swap() {
  store.setLanguagePair(langB.value, langA.value)
}
</script>

<style scoped>
.lang-picker {
  display: flex;
  align-items: center;
  gap: var(--gap);
  padding: var(--gap);
  background: var(--bg-card);
  border-top: 1px solid var(--border);
  border-bottom: 1px solid var(--border);
}

.lang-btn {
  flex: 1;
  min-height: var(--tap-min);
  background: var(--bg-input);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  font-size: var(--font-base);
  font-weight: 600;
  padding: 8px 12px;
}

.lang-btn:hover {
  background: var(--accent);
  color: var(--accent-fg);
  border-color: var(--accent);
}

.swap-btn {
  min-width: var(--tap-min);
  min-height: var(--tap-min);
  font-size: 22px;
  border-radius: var(--radius);
  background: var(--bg-input);
  border: 1px solid var(--border);
}

.lang-dialog {
  border: none;
  border-radius: var(--radius);
  background: var(--bg-card);
  padding: 8px;
  min-width: 240px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
}

.lang-dialog::backdrop {
  background: rgba(0, 0, 0, 0.4);
}

.lang-options {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.lang-option {
  min-height: var(--tap-min);
  padding: 12px 16px;
  border-radius: 8px;
  text-align: left;
  font-size: var(--font-base);
  background: transparent;
}

.lang-option:hover,
.lang-option.selected {
  background: var(--accent);
  color: var(--accent-fg);
}
</style>
