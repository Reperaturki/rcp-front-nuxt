<template>
  <footer>
    <WaveDivider
      class="text-zinc-50 dark:text-zinc-800"
      v-if="$route.name === 'index'"
    />
    <div class="bg-zinc-50 dark:bg-zinc-800 dark:border-gray-800">
      <UContainer
        class="py-6 text-center text-sm text-gray-500 dark:text-gray-400"
      >
        &copy; 2026 Created by Patryk Gonet || Fully refactored and maintained
        by Jakub Uryga ⚡ - Treści, grafiki oraz kod źródłowy stanowią własność
        intelektualną autora. Zabrania się kopiowania, modyfikowania oraz
        rozpowszechniania bez pisemnej zgody.
      </UContainer>
    </div>
  </footer>
</template>
