<script setup lang="ts">
import { RouterLink, RouterView } from 'vue-router'

const tabs = [
  { to: { name: 'budget' }, label: 'Budżet' },
  { to: { name: 'expenses' }, label: 'Wydatki' },
  { to: { name: 'settings' }, label: 'Ustawienia' },
]
</script>

<template>
  <div class="layout">
    <header class="header">
      <span class="brand">Kopertly</span>
      <nav class="tabs" aria-label="Zakładki">
        <RouterLink v-for="tab in tabs" :key="tab.label" :to="tab.to" class="tab">
          {{ tab.label }}
        </RouterLink>
      </nav>
    </header>
    <main class="content">
      <RouterView />
    </main>
  </div>
</template>

<style scoped>
.layout {
  max-width: 960px;
  margin: 0 auto;
  padding: 0 16px;
}

.header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 0;
  border-bottom: 1px solid var(--border);
}

.brand {
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--accent);
}

.tabs {
  display: flex;
  gap: 4px;
}

.tab {
  padding: 8px 14px;
  border-radius: 8px;
  color: var(--text-muted);
  text-decoration: none;
  font-weight: 500;
}

.tab:hover {
  background: var(--surface-hover);
  color: var(--text);
}

.tab.router-link-active {
  background: var(--accent-soft);
  color: var(--accent);
}

.content {
  padding: 24px 0;
}
</style>
