<script setup lang="ts">
import type { GetAllDepartmentsResponse } from '~/types/models/department';

const departmentId = defineModel<string>({ required: true });
const api = useApi();
const departments = ref<GetAllDepartmentsResponse['departments']>([]);
const isLoading = ref(true);

onMounted(async () => {
  try {
    const result = await api.department.getAllDepartments();
    departments.value = result.departments;
  } catch (e: any) {
    useFetchErrorHandler('Oddziały firmy', e);
  } finally {
    isLoading.value = false;
  }
});
</script>

<template>
  <UFormField label="Oddział firmy" name="departmentId" required>
    <USelectMenu
      v-model="departmentId"
      value-key="id"
      label-key="name"
      :items="departments"
      :loading="isLoading"
      :disabled="isLoading"
      :search-input="{ placeholder: 'Szukaj oddziału' }"
      placeholder="Wybierz oddział"
      class="w-full"
      :ui="{ value: 'whitespace-normal text-left' }"
    >
      <template #empty>Brak pasujących oddziałów</template>
    </USelectMenu>
  </UFormField>
</template>
