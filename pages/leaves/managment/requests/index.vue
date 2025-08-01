<script setup lang="ts">
import type { BreadcrumbItem, TableColumn } from '#ui/types';
import { FetchError } from 'ofetch';
import { LeaveTypes, LeaveTypesLabels } from '~/constants/leaveTypes';

const UBadge = resolveComponent('UBadge');

definePageMeta({
  layout: 'leaves-manager',
});

type Leaves = {
  id: string;
  startDate: Date;
  endDate: Date;
  employee: { id: string; firstName: string; lastName: string };
  isApproved: boolean;
  createdAt: Date;
  rejectedAt: Date | null;
};
const dataForTable = ref<Leaves[]>([]);
const api = useApi();
const toast = useToast();
const isLoading = ref<boolean>(false);
const breadcrumbItems: BreadcrumbItem[] = [
  {
    label: 'Panel administracyjny',
    to: '/leaves/managment/',
  },
  {
    label: 'Wnioski o urlop',
    to: '/leaves/managment/requests',
  },
];

const columns: TableColumn<Leaves>[] = [
  {
    accessorKey: 'startDate',
    header: 'Początek urlopu',
    cell: ({ row }) => {
      return h('span', formatDate(row.getValue('startDate')));
    },
  },
  {
    accessorKey: 'endDate',
    header: 'Koniec urlopu',
    cell: ({ row }) => {
      return h('span', formatDate(row.getValue('endDate')));
    },
  },
  {
    accessorKey: 'employee',
    header: 'Pracownik',
    cell: ({ row }) => {
      const employee = row.getValue('employee') as {
        id: string;
        firstName: string;
        lastName: string;
      };
      return h(
        resolveComponent('NuxtLink'),
        {
          to: `#`,
          class: 'text-primary underline',
        },
        () => `${employee.firstName + ' ' + employee.lastName}`
      );
    },
  },
  {
    accessorKey: 'createdAt',
    header: 'Data złożenia wniosku',
    cell: ({ row }) => {
      return h(
        resolveComponent('NuxtLink'),
        {
          to: `#`,
          class: 'text-primary underline',
        },
        () =>
          `${new Date(row.getValue('createdAt')).toLocaleString('pl-PL', {
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
          })}`
      );
    },
  },
  {
    accessorKey: 'isApproved',
    header: 'Status',
    cell: ({ row }) => {
      const isApproved = row.getValue('isApproved') as boolean;
      const rejectedAt = row.getValue('rejectedAt') as Date;
      const badgeColor = rejectedAt ? 'error' : isApproved ? 'success' : 'warning';
      const badgeContent = rejectedAt
        ? 'Odrzucony'
        : isApproved
        ? 'Zatwierdzony'
        : 'Niezatwierdzony';
      return h(
        UBadge,
        {
          color: badgeColor,
          variant: 'subtle',
        },
        () => badgeContent
      );
    },
  },
  {
    accessorKey: 'type',
    header: 'Typ urlopu',
    cell: ({ row }) => {
      const type = row.getValue('type') as LeaveTypes;
      if (Object.values(LeaveTypes).includes(type)) {
        return h('span', LeaveTypesLabels[type]);
      } else {
        return h('span', 'Nieznany typ');
      }
    },
  },
  {
    id: 'actions',
    header: 'Działania',
    meta: {
      class: {
        th: 'text-center',
        td: 'text-center space-x-2',
      },
    },
    cell: ({ row }) => {
      if (!row.getValue('isApproved') && !row.getValue('rejectedAt')) {
        const leaveId = row.getValue('id') as string;
        return h(
          'div',
          { class: 'flex flex-col items-center justify-center gap-2' },
          [
            h(
              resolveComponent('UButton'),
              {
                color: 'success',
                icon: 'i-lucide-check',
                variant: 'subtle',
                class: 'cursor-pointer w-[110px] flex justify-center',
                onClick: () => changeLeaveStatus('approve', leaveId),
              },
              () => 'Zatwierdź'
            ),
            h(
              resolveComponent('UButton'),
              {
                color: 'error',
                icon: 'i-lucide-x',
                variant: 'subtle',
                class: 'cursor-pointer w-[110px] flex justify-center',
                onClick: () => changeLeaveStatus('disapprove', leaveId),
              },
              () => 'Odrzuć'
            ),
          ]
        );
      } else if (row.getValue('isApproved')) {
        return h(
          'div',
          { class: 'flex flex-col items-center justify-center gap-2' },
          [
            h(
              resolveComponent('UButton'),
              {
                color: 'info',
                icon: 'i-lucide-newspaper',
                variant: 'subtle',
                class: 'cursor-pointer flex justify-center',
                onClick: () => downloadLeaveRequestDOC(row.getValue('id')),
              },
              () => 'Generuj wniosek'
            ),
          ]
        );
      } else {
        return h('span', 'Brak dostępnych akcji');
      }
    },
  },
  {
    accessorKey: 'rejectedAt',
    header: () => null,
    cell: () => null,
  },
  {
    accessorKey: 'id',
    header: () => null,
    cell: () => null,
  },
];

const loadLeaves = async () => {
  isLoading.value = true;
  dataForTable.value = [];

  try {
    const data = await api.leave.getAll();

    data.leaves.forEach((leave) => {
      dataForTable.value.push(leave);
    });
  } catch (e: any) {
    if (e instanceof FetchError) {
      toast.add({
        title: 'Wystąpił błąd',
        description: `${e.statusCode}: ${e.response?._data.message}`,
        color: 'error',
        duration: 3000,
      });

      return;
    }
    toast.add({
      title: e?.statusMessage || 'Błąd połączenia',
      description: e?.data?.message || 'Coś poszło nie tak',
      color: 'error',
      duration: 3000,
    });
  } finally {
    isLoading.value = false;
  }
};

const changeLeaveStatus = async (newType: string, leaveId: string) => {
  try {
    if (newType === 'approve') {
      await api.leave.approve({ leaveId });

      toast.add({
        title: 'Sukces',
        description: `Urlop został zatwierdzony poprawnie`,
        color: 'success',
        duration: 5000,
      });
    } else if (newType === 'disapprove') {
      await api.leave.disapprove({ leaveId });

      toast.add({
        title: 'Sukces',
        description: `Urlop został odrzucony poprawnie`,
        color: 'success',
        duration: 5000,
      });
    }

    await loadLeaves();
  } catch (e: any) {
    if (e instanceof FetchError) {
      toast.add({
        title: 'Wystąpił błąd',
        description: `${e.statusCode}: ${e.response?._data.message}`,
        color: 'error',
        duration: 3000,
      });

      return;
    }
    toast.add({
      title: e?.statusMessage || 'Błąd połączenia',
      description: e?.data?.message || 'Coś poszło nie tak',
      color: 'error',
      duration: 3000,
    });
  } finally {
    isLoading.value = false;
  }
};

const downloadLeaveRequestDOC = async (leaveId: string) => {
  try {
    const response = await fetch(
      `${useRuntimeConfig().public.apiBase}leave/request/pdf/${leaveId}`,
      {
        method: 'GET',
        credentials: 'include',
      }
    );

    if (!response.ok) {
      toast.add({
        title: 'Nie udało się pobrać zestawienia',
        color: 'error',
        description: response.statusText,
      });
      return;
    }

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');

    const filename = `Wniosek_Urlopowy_${leaveId}.docx`;

    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  } catch (e: any) {
    toast.add({
      title: 'Nie udało się pobrać zestawienia',
      color: 'error',
      description: e,
    });
  }
};

onMounted(async () => {
  await loadLeaves();
});
</script>

<template>
  <div class="space-y-6" v-if="!isLoading">
    <UBreadcrumb :items="breadcrumbItems">
      <template #separator>
        <span class="mx-2 text-(--ui-text-muted)">/</span>
      </template>
    </UBreadcrumb>

    <div class="flex justify-between">
      <h1 class="text-2xl font-bold">Wnioski urlopowe</h1>
    </div>

    <div class="flex flex-col gap-8 flex-1 w-full">
      <div class="w-full">
        <UCard class="bg-zinc-100 dark:bg-zinc-800">
          <div>
            <UTable
              :ui="{ thead: 'bg-zinc-50 dark:bg-zinc-950' }"
              :data="dataForTable"
              :columns="columns"
            />
          </div>
        </UCard>
      </div>
    </div>
  </div>
</template>
