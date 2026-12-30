<script setup lang="ts">
import { endOfMonth, format, startOfMonth } from 'date-fns';
import { parseDate } from '@internationalized/date';
import type { DateRange } from 'reka-ui';
import type { BulkAttendanceResponse } from '~/types/models/attendance';
import type { BulkAttendanceRequest } from '~/types/schemas/attendance';
import { fetchAllEmployees } from '~/utils/fetchAllEmployees';

const props = defineProps<{ month: Date }>();
const api = useApi();
const toast = useToast();
const open = ref(false);
const busy = ref(false);
const employees = ref<{ value: string; label: string }[]>([]);
const emptyDays = ref<Record<string, number>>({});
const checkingDays = ref(false);
const checkFailed = ref(false);
const skipEmptyDays = ref(true);
const search = ref('');
const selected = ref<string[]>([]);
const dates = shallowRef<DateRange | null>(null);
const from = computed(() => dates.value?.start?.toString() ?? '');
const to = computed(() => dates.value?.end?.toString() ?? '');
const rangeLabel = computed(() => {
  if (!from.value) return 'Wybierz zakres dat';
  const first = from.value.split('-').reverse().join('.');
  const last = to.value ? to.value.split('-').reverse().join('.') : 'wybierz koniec';
  return first + ' – ' + last;
});
const rangeTooLong = computed(() => Date.parse(to.value) - Date.parse(from.value) > 365 * 86400000);
const rangeError = computed(() => {
  if (!from.value || !to.value) return;
  if (from.value > to.value) return 'Data końcowa nie może być wcześniejsza niż początkowa.';
  if (rangeTooLong.value) return 'Wybierz maksymalnie 366 dni.';
});
const custom = ref(false);
const hours = ref(8);
const extendExit = ref(false);
const preview = ref<BulkAttendanceResponse>();
const showSkipped = ref(false);

const filtered = computed(() => {
  const query = search.value.toLowerCase().trim();
  return employees.value.filter((person) => person.label.toLowerCase().includes(query));
});
const columns = [
  { accessorKey: 'employee', header: 'Pracownik' },
  { accessorKey: 'date', header: 'Data' },
  { accessorKey: 'description', header: 'Operacja' },
];
const rows = computed(() => preview.value?.rows.filter((row) => showSkipped.value || !row.skipped) ?? []);
const minutes = computed(() => Math.round(Number(hours.value) * 60));
const invalid = computed(() =>
  !selected.value.length || !from.value || !to.value || !!rangeError.value ||
  (custom.value && !(minutes.value > 0 && minutes.value < 1440))
);

const request = computed<BulkAttendanceRequest>(() => ({
  employeeIds: [...selected.value],
  from: from.value,
  to: to.value,
  minutes: custom.value ? minutes.value : undefined,
  skipEmptyDays: skipEmptyDays.value,
  extendExit: extendExit.value,
}));

watch(request, () => {
  preview.value = undefined;
}, { flush: 'sync' });

watch([open, from, to], async ([visible, startDate, endDate], _, onCleanup) => {
  emptyDays.value = {};
  checkingDays.value = false;
  checkFailed.value = false;
  if (!visible || !startDate || !endDate || rangeError.value) return;

  const controller = new AbortController();
  onCleanup(() => controller.abort());
  checkingDays.value = true;
  try {
    const counts = await api.attendance.getEmptyDays(startDate, endDate, controller.signal);
    if (!controller.signal.aborted) emptyDays.value = counts;
  } catch {
    if (!controller.signal.aborted) checkFailed.value = true;
  } finally {
    if (!controller.signal.aborted) checkingDays.value = false;
  }
});

async function start() {
  busy.value = true;
  try {
    const staff = await fetchAllEmployees(api.employee);
    const options = staff.map((person) => {
      const name = [person.lastName, person.firstName, person.middleName].filter(Boolean).join(' ');
      return { value: person.id, label: name + (person.department ? ' · ' + person.department.name : '') };
    });
    employees.value = options.sort((a, b) => a.label.localeCompare(b.label, 'pl'));
    search.value = '';
    selected.value = [];
    const start = startOfMonth(props.month);
    const end = Math.min(Date.now(), endOfMonth(props.month).getTime());
    dates.value = start.getTime() > end ? null : {
      start: parseDate(format(start, 'yyyy-MM-dd')),
      end: parseDate(format(end, 'yyyy-MM-dd')),
    };
    custom.value = false;
    hours.value = 8;
    skipEmptyDays.value = true;
    extendExit.value = false;
    preview.value = undefined;
    open.value = true;
  } catch (error) {
    useFetchErrorHandler('Pracownicy', error);
  } finally {
    busy.value = false;
  }
}

function selectFiltered() {
  selected.value = [...new Set([...selected.value, ...filtered.value.map((person) => person.value)])];
}

async function submit() {
  if (busy.value || invalid.value) return;
  busy.value = true;
  const params = request.value;
  const previewId = preview.value?.previewId;
  try {
    const result = await api.attendance.bulkFill({ ...params, previewId });
    if (!previewId) {
      if (params !== request.value) return;
      preview.value = result;
      showSkipped.value = !result.added && !result.moved;
      return;
    }
    open.value = false;
    toast.add({
      title: 'Uzupełniono czas pracy',
      description: `Dodane odbicia: ${result.added}. Przesunięte wyjścia: ${result.moved}.`,
      color: 'success',
    });
  } catch (error) {
    preview.value = undefined;
    useFetchErrorHandler('Uzupełnianie czasu pracy', error);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <UButton icon="i-lucide-clock-plus" :loading="busy && !open" @click="start">
    Uzupełnij czas pracy
  </UButton>
  <UModal v-model:open="open" title="Uzupełnij czas pracy" :dismissible="!busy"
    :close="!busy" :ui="{ content: 'sm:max-w-2xl' }">
    <template #body>
      <fieldset v-if="!preview" class="space-y-4" :disabled="busy">
        <div class="flex flex-wrap items-center gap-2">
          <strong class="mr-auto">Wybrano {{ selected.length }} z {{ employees.length }}</strong>
          <UButton variant="link" @click="selectFiltered">
            {{ search.trim() ? 'Zaznacz wyniki' : 'Zaznacz wszystkich' }}
          </UButton>
          <UButton variant="link" color="neutral" @click="selected = []">Wyczyść wybór</UButton>
        </div>
        <UInput v-model="search" class="w-full" icon="i-lucide-search" placeholder="Nazwisko, imię lub dział" />
        <p v-if="checkingDays" role="status" class="text-sm text-muted">Sprawdzam dni bez odbić…</p>
        <p v-else-if="checkFailed" role="alert" class="text-sm text-warning">
          Nie udało się sprawdzić dni bez odbić. Podgląd przeliczy je ponownie.
        </p>
        <div class="max-h-44 overflow-y-auto rounded-md border border-default p-2">
          <UCheckboxGroup v-if="filtered.length" v-model="selected" :items="filtered">
            <template #label="{ item }">
              {{ item.label }}
              <UBadge v-if="emptyDays[item.value]" color="warning" variant="subtle" size="sm" class="ml-1">
                {{ emptyDays[item.value] }} {{ emptyDays[item.value] === 1 ? 'dzień' : 'dni' }} bez odbić
              </UBadge>
            </template>
          </UCheckboxGroup>
          <p v-else>Brak pracowników</p>
        </div>
        <UFormField label="Zakres dat" :error="rangeError">
          <UPopover>
            <UButton icon="i-lucide-calendar-days" color="neutral" variant="outline" class="w-full">
              {{ rangeLabel }}
            </UButton>
            <template #content>
              <UCalendar v-model="dates" range :week-starts-on="1" class="p-2" />
            </template>
          </UPopover>
        </UFormField>
        <UCheckbox v-model="skipEmptyDays" label="Pomijaj dni bez odbić"
          description="Odznacz, aby dodać wejście według grafiku i wyliczyć wyjście." />
        <UCheckbox v-model="custom" label="Podaj liczbę godzin dziennie zamiast etatu pracownika" />
        <UFormField v-if="custom" label="Godziny dziennie" help="Np. 6,5 oznacza 6 godzin i 30 minut.">
          <UInputNumber v-model="hours" locale="pl-PL" :min="0" :max="24" :step="0.5" :step-snapping="false" />
        </UFormField>
        <UCheckbox v-model="extendExit" label="Przesuń ostatnie wyjście, jeśli brakuje godzin"
          description="Wydłuża tylko zakończony dzień. Nadgodziny pozostają bez zmian." />
        <p class="text-sm text-muted">
          Pomijamy weekendy, święta i zatwierdzone nieobecności.
        </p>
      </fieldset>
      <div v-else class="space-y-4 text-sm">
        <p>{{ rangeLabel }} · Wybrano {{ selected.length }} · {{ custom ? hours + ' godz. dziennie' : 'Według etatu' }}</p>
        <p class="font-semibold">Dodane odbicia: {{ preview.added }} · Przesunięte wyjścia: {{ preview.moved }}</p>
        <p>Dni wolne i nieobecności: {{ preview.daysOff }}</p>
        <UCheckbox v-model="showSkipped"
          :label="`Pokaż pozostałe pominięte dni (${preview.rows.filter(row => row.skipped).length})`" />
        <UTable v-if="rows.length" :data="rows" :columns="columns" sticky class="max-h-80"
          :ui="{ td: 'py-2 px-2', th: 'px-2' }">
          <template #description-cell="{ row }">
            <span class="whitespace-normal" :class="{ 'text-muted': row.original.skipped }">
              {{ row.original.description }}
            </span>
          </template>
        </UTable>
        <p v-if="!preview.added && !preview.moved">Brak zmian do zapisania.</p>
      </div>
    </template>
    <template #footer>
      <UButton color="neutral" variant="outline" :disabled="busy"
        @click="() => { preview ? preview = undefined : open = false }">{{ preview ? 'Wróć' : 'Anuluj' }}</UButton>
      <UButton class="ml-auto" :loading="busy"
        :disabled="invalid || (!!preview && !preview.added && !preview.moved)" @click="submit">
        {{ preview ? 'Zapisz zmiany' : 'Pokaż podgląd' }}
      </UButton>
    </template>
  </UModal>
</template>
