<script setup lang="ts">
import type { BreadcrumbItem } from '#ui/types';
import type { GetTravelTimesResponse } from '~/types/models/department';
import { TravelMinutesSchema } from '~/types/schemas/department';

definePageMeta({ layout: 'admin' });

const api = useApi();
const toast = useToast();
const breadcrumbItems: BreadcrumbItem[] = [
  { label: 'Panel administracyjny', to: '/dashboard' },
  { label: 'Czasy przejazdów', to: '/dashboard/travel-times' },
];
const departments = ref<GetTravelTimesResponse['departments']>([]);
const saved = ref<Record<string, string>>({});
const values = ref<Record<string, string>>({});
const isLoading = ref(true);
const isSaving = ref(false);
const loadFailed = ref(false);

const pairKey = (a: string, b: string) => [a, b].sort().join(':');
const rows = computed(() => departments.value.map((row, i) => ({
  ...row,
  cells: departments.value.map((column, j) => ({
    key: pairKey(row.id, column.id),
    columnId: column.id,
    label: `${row.name} – ${column.name}, czas w minutach`,
    editable: i < j,
    diagonal: i === j,
  })),
})));

const changes = computed(() => rows.value.flatMap(row => row.cells
  .filter(cell => cell.editable && (values.value[cell.key] ?? '') !== (saved.value[cell.key] ?? ''))
  .map(cell => {
    const value = values.value[cell.key] ?? '';
    const minutes = value === '' ? null : /^\d+$/.test(value) ? Number(value) : NaN;
    return { departmentAId: row.id, departmentBId: cell.columnId, minutes };
  })
));
const invalid = computed(() => changes.value.some(({ minutes }) =>
  !TravelMinutesSchema.safeParse(minutes).success
));

const reset = () => {
  values.value = { ...saved.value };
};
const fetchTravelTimes = async () => {
  isLoading.value = true;
  loadFailed.value = false;
  try {
    const result = await api.department.getTravelTimes();
    departments.value = result.departments;
    saved.value = Object.fromEntries(result.travelTimes.map(time => [
      pairKey(time.departmentAId, time.departmentBId), String(time.minutes),
    ]));
    reset();
  } catch (e: any) {
    loadFailed.value = true;
    useFetchErrorHandler('Czasy przejazdów', e);
  } finally {
    isLoading.value = false;
  }
};
const save = async () => {
  if (isSaving.value || invalid.value || !changes.value.length) return;
  isSaving.value = true;
  try {
    await api.department.updateTravelTimes({ travelTimes: changes.value });
    saved.value = { ...values.value };
    toast.add({ title: 'Zapisano czasy przejazdów', color: 'success' });
  } catch (e: any) {
    useFetchErrorHandler('Czasy przejazdów', e);
  } finally {
    isSaving.value = false;
  }
};

onMounted(fetchTravelTimes);
</script>

<template>
  <div class="space-y-6">
    <UBreadcrumb :items="breadcrumbItems" />
    <h1 class="text-2xl font-bold">Czasy przejazdów</h1>
    <UCard>
      <UProgress v-if="isLoading" aria-label="Wczytywanie czasów przejazdów" />
      <UButton v-else-if="loadFailed" label="Spróbuj ponownie" @click="fetchTravelTimes" />
      <p v-else-if="departments.length < 2">
        Do ustawienia czasu przejazdu potrzebne są co najmniej dwa oddziały.
        <ULink to="/dashboard/departments" class="text-primary underline">Przejdź do oddziałów</ULink>
      </p>
      <form v-else class="space-y-5" @submit.prevent="save">
        <p class="text-sm text-muted">
          Wpisz czas w minutach. Obowiązuje w obu kierunkach. Aby usunąć czas przejazdu, wyczyść pole.
        </p>
        <div class="max-h-[60vh] overflow-auto rounded-lg border border-default">
          <table class="w-full text-sm text-center">
            <caption class="sr-only">Czas przejazdu między oddziałami w minutach</caption>
            <thead class="sticky top-0 z-10 bg-elevated">
              <tr>
                <th scope="col" class="sticky left-0 bg-elevated p-3 text-left">Oddział</th>
                <th v-for="department in departments" :key="department.id" scope="col" class="min-w-28 p-3">
                  {{ department.name }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in rows" :key="row.id" class="border-t border-default">
                <th scope="row" class="sticky left-0 z-1 bg-default p-3 text-left">{{ row.name }}</th>
                <td v-for="cell in row.cells" :key="cell.key" class="p-2 tabular-nums">
                  <span v-if="cell.diagonal" class="text-dimmed">—</span>
                  <UInput
                    v-else-if="cell.editable"
                    :model-value="values[cell.key] ?? ''"
                    @update:model-value="values[cell.key] = String($event ?? '')"
                    inputmode="numeric"
                    pattern="[0-9]*"
                    :aria-label="cell.label"
                    :disabled="isSaving"
                    class="w-24"
                    :ui="{ base: 'text-center' }"
                  />
                  <span v-else class="text-muted">{{ values[cell.key] || '—' }}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-if="invalid" role="alert" class="text-sm text-error">
          Wpisz liczbę całkowitą większą lub równą zero.
        </p>
        <div class="flex justify-end gap-2">
          <UButton label="Anuluj" color="neutral" variant="outline" type="button"
            :disabled="isSaving || !changes.length" @click="reset" />
          <UButton label="Zapisz zmiany" icon="i-lucide-check" type="submit"
            :disabled="invalid || !changes.length" :loading="isSaving" />
        </div>
      </form>
    </UCard>
  </div>
</template>
