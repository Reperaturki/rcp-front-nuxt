<script setup lang="ts">
import { ref, onMounted } from 'vue';
import type { BreadcrumbItem } from '#ui/types';
import { createEventModalPlugin } from '@schedule-x/event-modal';
import { createEventsServicePlugin } from '@schedule-x/events-service';
import { ScheduleXCalendar } from '@schedule-x/vue';
import {
  createCalendar,
  createViewMonthAgenda,
  createViewMonthGrid,
} from '@schedule-x/calendar';
import '@schedule-x/theme-default/dist/index.css';
import { calendarColors } from '~/constants/calendarColors';
import type Leave from '~/pages/dashboard/leaves/[leave].vue';

definePageMeta({
  layout: 'leaves-manager',
});

const api = useApi();
let calendarApp: any;
const breadcrumbItems: BreadcrumbItem[] = [
  {
    label: 'Panel administracyjny',
    to: '/leaves/managment/calendar',
  },
  {
    label: 'Kalendarz urlopów',
    to: '/leaves/managment/calendar',
  },
];

onMounted(async () => {
  const eventModal = createEventModalPlugin();
  const eventsService = createEventsServicePlugin();

  calendarApp = createCalendar({
    views: [createViewMonthGrid(), createViewMonthAgenda()],
    plugins: [eventModal, eventsService],
    calendars: calendarColors,
    locale: 'pl-PL',
  });

  const data = await api.leave.getAll({ onlyApproved: true });
  data.leaves.forEach((leave) => {
    const event = {
      id: leave.id,
      title: `Urlop ${leave.employee.firstName} ${leave.employee.lastName}`,
      start: new Date(leave.startDate).toISOString().slice(0, 10),
      end: new Date(leave.endDate).toISOString().slice(0, 10),
      calendarId:
        Object.keys(calendarColors)[
          Math.floor(Math.random() * Object.keys(calendarColors).length)
        ],
    };

    if (!leave.rejectedAt && leave.isApproved) {
      eventsService.add(event);
    }
  });
});
</script>

<template>
  <div class="space-y-6">
    <UBreadcrumb :items="breadcrumbItems">
      <template #separator>
        <span class="mx-2 text-muted">/</span>
      </template>
    </UBreadcrumb>

    <div class="flex justify-between">
      <h1 class="text-2xl font-bold">Kalendarz urlopów</h1>
    </div>

    <div>
      <ClientOnly>
        <ScheduleXCalendar
          v-if="calendarApp"
          style="height: 800px"
          :calendar-app="calendarApp"
        />
      </ClientOnly>
    </div>
  </div>
</template>

<style>
:root {
  --sx-color-surface: #fff;
  --sx-color-surface-dim: #fff;
  --sx-color-surface-bright: #fff;
  --sx-color-surface-container: #fff;
  --sx-color-surface-container-low: #fff;
  --sx-color-surface-container-high: #fff;
  --sx-color-background: #fff;
  --sx-internal-color-light-gray: #fff;

  --sx-color-outline: #8f8f8f;
  --sx-color-outline-variant: #a0a0a088;

  --sx-color-primary: #10b981;
  --sx-color-on-primary: #fff;
}
</style>
