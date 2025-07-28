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
  type CalendarEventExternal,
} from '@schedule-x/calendar';
import '@schedule-x/theme-default/dist/index.css';
import { calendarColors } from '~/constants/calendarColors';

definePageMeta({
  layout: 'leaves-manager',
});

const api = useApi();
let calendarApp: any;
const breadcrumbItems: BreadcrumbItem[] = [
  {
    label: 'Panel administracyjny',
    to: '/leaves/managment',
  },
  {
    label: 'Kalendarz urlopów',
    to: '/leaves/managment',
  },
];

const renderCalendar = async () => {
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
    const event: CalendarEventExternal = {
      id: leave.id,
      title: `Urlop ${leave.employee.firstName} ${leave.employee.lastName}`,
      description: `Wniosek utworzony: ${new Date(leave.createdAt)
        .toISOString()
        .slice(0, 10)} 
        ${'\u00A0\u00A0\u00A0'}
        Wniosek zaakceptowany: ${new Date(leave.updatedAt)
          .toISOString()
          .slice(0, 10)}`,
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
};

onMounted(async () => {
  renderCalendar();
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
  --sx-color-primary: #10b981;
}

.dark {
  --sx-color-primary: #10b981;
}
</style>
