<script setup lang="ts">
import type { GetCardReaderByIdResponse } from '~/types/models/cardReader';

const departmentIds = defineModel<string[]>({ required: true });
const api = useApi();
const departments = ref<GetCardReaderByIdResponse['departments']>([]);
const isLoading = ref(true);

onMounted(async () => {
  try {
    const result = await api.department.getAllDepartments();
    departments.value = result.departments;
  } catch (e: any) {
    useFetchErrorHandler('Działy firmy', e);
  } finally {
    isLoading.value = false;
  }
});
</script>

<template>
  <UFormField label="Działy firmy" name="departmentIds" required>
    <USelectMenu
      v-model="departmentIds"
      multiple
      value-key="id"
      label-key="name"
      :items="departments"
      :loading="isLoading"
      :disabled="isLoading"
      :search-input="{ placeholder: 'Szukaj działu' }"
      placeholder="Wybierz działy"
      class="w-full"
      :ui="{ value: 'whitespace-normal text-left' }"
    >
      <template #empty>Brak pasujących działów</template>
    </USelectMenu>
  </UFormField>
</template>
