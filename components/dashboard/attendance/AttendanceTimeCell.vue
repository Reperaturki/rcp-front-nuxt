<script lang="ts">
const day = new Intl.DateTimeFormat('pl-PL', {
  timeZone: 'Europe/Warsaw',
  day: 'numeric',
  month: 'short',
});
const time = new Intl.DateTimeFormat('pl-PL', {
  timeZone: 'Europe/Warsaw',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});
</script>

<script setup lang="ts">
import type { AttendanceAdjustment } from '~/types/models/attendance';

const props = defineProps<{ reading: AttendanceAdjustment & { date: string } }>();
const actual = computed(() => new Date(props.reading.date));
const adjusted = computed(() => {
  const { adjustedTimestamp, travelMinutes } = props.reading;
  return travelMinutes && adjustedTimestamp ? new Date(adjustedTimestamp) : null;
});
</script>

<template>
  <div v-if="adjusted" class="space-y-0.5 tabular-nums">
    <div class="flex items-center gap-2">
      <span class="font-medium text-highlighted">
        {{ day.format(adjusted) }} {{ time.format(adjusted) }}
      </span>
      <span class="rounded bg-orange-100 px-1.5 py-0.5 text-xs font-medium text-orange-800 dark:bg-orange-400/15 dark:text-orange-300">
        {{ adjusted < actual ? '−' : '+' }}{{ reading.travelMinutes }} min
      </span>
    </div>
    <div class="text-xs text-muted">
      Faktyczne odbicie
      <span v-if="day.format(actual) !== day.format(adjusted)">{{ day.format(actual) }}</span>
      {{ time.format(actual) }}
    </div>
  </div>
  <span v-else>{{ day.format(actual) }} {{ time.format(actual) }}</span>
</template>
