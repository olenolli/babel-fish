<template>
  <Teleport to="body">
    <dialog ref="dialogRef" class="settings-sheet" aria-label="Settings" @click.self="close">
      <div class="sheet-inner">
        <div class="sheet-header">
          <h2>Settings</h2>
          <button class="close-btn" aria-label="Close settings" @click="close">✕</button>
        </div>

        <div class="sheet-body">
          <!-- API Key -->
          <section class="setting-group">
            <label class="setting-label" for="api-key">Anthropic API Key</label>
            <div class="key-row">
              <input
                id="api-key"
                v-model="apiKey"
                :type="showKey ? 'text' : 'password'"
                class="setting-input"
                placeholder="sk-ant-…"
                autocomplete="off"
                spellcheck="false"
              />
              <button
                class="icon-btn"
                :aria-label="showKey ? 'Hide key' : 'Show key'"
                @click="showKey = !showKey"
              >
                {{ showKey ? '🙈' : '👁' }}
              </button>
              <button class="icon-btn" aria-label="Test API key" @click="testKey">
                {{ testStatus === 'ok' ? '✓' : testStatus === 'err' ? '✗' : '⚡' }}
              </button>
            </div>
            <p v-if="testStatus === 'ok'" class="hint ok">Key is valid.</p>
            <p v-if="testStatus === 'err'" class="hint err">
              Key check failed — verify and try again.
            </p>
          </section>

          <!-- Languages -->
          <section class="setting-group">
            <label class="setting-label" for="lang-a">Language A</label>
            <select id="lang-a" v-model="langA" class="setting-input">
              <option v-for="l in LANGUAGES" :key="l" :value="l" :disabled="l === langB">
                {{ LANGUAGE_NAMES[l] }}
              </option>
            </select>

            <label class="setting-label" for="lang-b">Language B</label>
            <select id="lang-b" v-model="langB" class="setting-input">
              <option v-for="l in LANGUAGES" :key="l" :value="l" :disabled="l === langA">
                {{ LANGUAGE_NAMES[l] }}
              </option>
            </select>
          </section>

          <!-- Model -->
          <section class="setting-group">
            <label class="setting-label" for="model">Model</label>
            <select id="model" v-model="model" class="setting-input">
              <option value="claude-sonnet-4-6">Claude Sonnet 4.6</option>
              <option value="claude-haiku-4-5-20251001">Claude Haiku 4.5</option>
              <option value="claude-opus-4-7">Claude Opus 4.7</option>
            </select>
          </section>

          <!-- Speak aloud -->
          <section class="setting-group toggle-row">
            <label class="setting-label" for="speak-aloud">Speak translation aloud</label>
            <input id="speak-aloud" v-model="speakAloud" type="checkbox" class="toggle" />
          </section>

          <!-- Budget -->
          <section id="budget-section" class="setting-group">
            <label class="setting-label" for="budget-cap">Monthly budget cap (USD)</label>
            <input
              id="budget-cap"
              v-model.number="budgetCapUsd"
              type="number"
              min="0"
              step="0.5"
              class="setting-input"
            />
            <p class="hint">
              Spent: ${{ totalUsd.toFixed(4) }} &mdash; Status:
              <strong :class="`status-${budgetStatus}`">{{ budgetStatus }}</strong>
            </p>
            <button class="action-btn" @click="resetBudget">Reset spending counter</button>
          </section>

          <!-- Danger zone -->
          <section class="setting-group">
            <button class="action-btn danger" @click="clearConversation">Clear conversation</button>
          </section>
        </div>
      </div>
    </dialog>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useSettingsStore } from '@/modules/settings/store'
import { useBudgetStore } from '@/modules/budget/store'
import { useConversationStore } from '@/modules/conversation/store'
import { LANGUAGE_NAMES } from '@/types'
import type { Language } from '@/types'

const LANGUAGES: Language[] = ['en', 'fi', 'et', 'de', 'pt']

const dialogRef = ref<HTMLDialogElement | null>(null)

const settings = useSettingsStore()
const budget = useBudgetStore()
const conversation = useConversationStore()

const { apiKey, langA, langB, speakAloud, model, budgetCapUsd } = storeToRefs(settings)
const { totalUsd, status: budgetStatus } = storeToRefs(budget)

const showKey = ref(false)
const testStatus = ref<'idle' | 'ok' | 'err'>('idle')

async function testKey() {
  testStatus.value = 'idle'
  try {
    const res = await fetch('https://api.anthropic.com/v1/models', {
      headers: {
        'x-api-key': apiKey.value,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
    })
    testStatus.value = res.ok ? 'ok' : 'err'
  } catch {
    testStatus.value = 'err'
  }
}

function resetBudget() {
  budget.reset()
}

function clearConversation() {
  conversation.clear()
}

function open() {
  dialogRef.value?.showModal()
}

function close() {
  dialogRef.value?.close()
}

// Keep budget store cap in sync when settings value changes
watch(
  () => settings.budgetCapUsd,
  (v) => {
    budget.capUsd = v
  },
  { immediate: true },
)

defineExpose({ open, close })
</script>

<style scoped>
.settings-sheet {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  max-width: 560px;
  margin: 0 auto;
  width: 100%;
  border: none;
  border-radius: var(--radius) var(--radius) 0 0;
  background: var(--bg-card);
  padding: 0;
  max-height: 85dvh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.settings-sheet::backdrop {
  background: rgba(0, 0, 0, 0.5);
}

.sheet-inner {
  display: flex;
  flex-direction: column;
  max-height: 85dvh;
}

.sheet-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid var(--border);
  position: sticky;
  top: 0;
  background: var(--bg-card);
}

.sheet-header h2 {
  font-size: 20px;
}

.close-btn {
  min-width: var(--tap-min);
  min-height: var(--tap-min);
  font-size: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.sheet-body {
  overflow-y: auto;
  padding: 16px 20px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.setting-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.toggle-row {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
}

.setting-label {
  font-weight: 600;
  font-size: 14px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--fg-secondary);
}

.setting-input {
  min-height: var(--tap-min);
  padding: 8px 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--bg-input);
  font-size: var(--font-base);
  width: 100%;
}

.key-row {
  display: flex;
  gap: 8px;
}

.key-row .setting-input {
  flex: 1;
}

.icon-btn {
  min-width: var(--tap-min);
  min-height: var(--tap-min);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--bg-input);
  font-size: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.toggle {
  width: 48px;
  height: 28px;
  accent-color: var(--accent);
}

.hint {
  font-size: 14px;
  color: var(--fg-secondary);
}

.hint.ok {
  color: #16a34a;
}

.hint.err {
  color: var(--err);
}

.action-btn {
  min-height: var(--tap-min);
  padding: 0 20px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--bg-input);
  font-size: var(--font-base);
  font-weight: 600;
  align-self: flex-start;
}

.action-btn.danger {
  color: var(--err);
  border-color: var(--err);
}

.status-ok {
  color: #16a34a;
}
.status-warn {
  color: var(--warn);
}
.status-blocked {
  color: var(--err);
}
</style>
