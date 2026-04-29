<template>
  <div class="app-layout">
    <header class="app-header">
      <button class="settings-cog" aria-label="Open settings" @click="settingsRef?.open()">
        ⚙
      </button>
      <h1 class="app-title">Babel Fish</h1>
      <BudgetIndicator @open-settings="settingsRef?.open()" />
    </header>

    <ConversationView v-model:error-message="errorMessage" class="app-transcript" />

    <LanguagePicker />

    <div class="input-area">
      <TextInput @error="errorMessage = $event" />
      <MicButton @error="errorMessage = $event" />
    </div>

    <SettingsSheet ref="settingsRef" />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import BudgetIndicator from '@/components/BudgetIndicator.vue'
import ConversationView from '@/components/ConversationView.vue'
import LanguagePicker from '@/components/LanguagePicker.vue'
import TextInput from '@/components/TextInput.vue'
import MicButton from '@/components/MicButton.vue'
import SettingsSheet from '@/components/SettingsSheet.vue'

const settingsRef = ref<InstanceType<typeof SettingsSheet> | null>(null)
const errorMessage = ref('')
</script>

<style>
@import '@/styles/tokens.css';

#app {
  height: 100dvh;
  display: flex;
  flex-direction: column;
}
</style>

<style scoped>
.app-layout {
  height: 100dvh;
  display: flex;
  flex-direction: column;
  max-width: 560px;
  margin: 0 auto;
  width: 100%;
}

.app-header {
  display: flex;
  align-items: center;
  padding: 10px 16px;
  background: var(--bg-card);
  border-bottom: 1px solid var(--border);
  gap: 12px;
}

.settings-cog {
  min-width: var(--tap-min);
  min-height: var(--tap-min);
  font-size: 22px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius);
  background: var(--bg-input);
}

.app-title {
  flex: 1;
  font-size: 20px;
  font-weight: 700;
  text-align: center;
}

.app-transcript {
  flex: 1;
  min-height: 0;
}

.input-area {
  padding: var(--gap);
  background: var(--bg-card);
  border-top: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  gap: var(--gap);
}
</style>
