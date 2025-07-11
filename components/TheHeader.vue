<script setup lang="ts">
import { ROUTES } from "../constants/routes";

const sessionStore = useSessionStore();

const logout = async () => {};
</script>

<template>
  <header
    class="bg-zinc-50 dark:bg-zinc-800 backdrop-blur border-b border-gray-200 dark:border-gray-800"
  >
    <UContainer class="py-4 flex justify-between items-center">
      <h1 class="text-xl font-bold">🕒 RCP System</h1>

      <div class="flex gap-3">
        <ColorToggle />
        <UButton
          v-if="sessionStore.isAdmin"
          label="Panel"
          color="primary"
          variant="soft"
          to="/dashboard"
        />
        <UButton
          v-if="!sessionStore.isAuthenticated"
          label="Zaloguj się"
          color="primary"
          variant="ghost"
          to="/login"
        />
        <UButton
          v-if="sessionStore.isAuthenticated"
          label="Wyloguj się"
          color="primary"
          variant="ghost"
          @click="logout"
        />
      </div>
    </UContainer>
  </header>
</template>
