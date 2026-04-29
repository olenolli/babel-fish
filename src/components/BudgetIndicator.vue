<template>
  <button
    class="budget-pill"
    :class="`status-${status}`"
    :aria-label="`Budget: ${label}. Open settings.`"
    @click="$emit('open-settings')"
  >
    {{ label }}
  </button>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useBudgetStore } from '@/modules/budget/store'

defineEmits<{ 'open-settings': [] }>()

const budgetStore = useBudgetStore()
const { totalUsd, capUsd, status } = storeToRefs(budgetStore)

const label = computed(() => {
  if (capUsd.value <= 0) return '$0.00'
  return `$${totalUsd.value.toFixed(2)} / $${capUsd.value.toFixed(0)}`
})
</script>

<style scoped>
.budget-pill {
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 14px;
  font-weight: 600;
  min-height: 32px;
  background: var(--bg-input);
  color: var(--fg-secondary);
  border: 1px solid var(--border);
  transition: background 0.2s;
}

.status-warn {
  color: var(--warn);
  border-color: var(--warn);
}

.status-blocked {
  color: var(--err);
  border-color: var(--err);
}
</style>
