<script setup lang="ts">
import { type UpdateLeaveRequest } from '~/types/schemas/leave';
import type { FormSubmitEvent, BreadcrumbItem } from '#ui/types';
import { FetchError } from 'ofetch';

//******META*********
definePageMeta({
  layout: 'admin',
});

//******VARIABLES/STATES*********
const route = useRoute();
const router = useRouter();
const api = useApi();
const toast = useToast();
const isLoading = ref(true);
const leaveId = route.params.leave as string;
const leave = ref<any>(null);
const state = reactive<Partial<UpdateLeaveRequest>>({
  leaveId,
  isApproved: false,
});
const breadcrumbItems: BreadcrumbItem[] = [
  {
    label: 'Panel administracyjny',
    to: '/dashboard',
  },
  {
    label: 'Pracownicy',
    to: '/dashboard/employees',
  },
  {
    label: 'Urlop',
    to: `/dashboard/leaves/${leaveId}`,
  },
];

//******FUNCTIONS*********
const deleteLeave = async () => {
  await api.leave.delete({ leaveId });
  router.push(`/dashboard/employees/${leave.value.employee.id}`);
};
const approveLeave = async () => {
  state.isApproved = true;

  try {
    await api.leave.update({
      leaveId: state.leaveId!,
      isApproved: true,
    });

    router.push(`/dashboard/employees/${leave.value.employee.id}`);

    toast.add({
      title: 'Sukces',
      description: 'Urlop został zatwierdzony.',
      color: 'success',
      duration: 3000,
    });
  } catch (e: any) {
    if (e instanceof FetchError) {
      if (e.statusCode === 422) {
        toast.add({
          title: 'Błąd zatwierdzania urlopu',
          description: 'Podane dane są błędne',
          color: 'error',
          duration: 3000,
        });

        return;
      }

      toast.add({
        title: 'Wystąpił błąd',
        description: e.message,
        color: 'error',
      });
      return;
    }

    toast.add({
      title: e?.statusMessage || 'Błąd połączenia',
      description: e?.data?.message || 'Coś poszło nie tak',
      color: 'error',
      duration: 3000,
    });
  }
};
onMounted(async () => {
  leave.value = await api.leave.getById({ leaveId });
  breadcrumbItems.splice(2, 0, {
    label: leave.value.employee.firstName + ' ' + leave.value.employee.lastName,
    to: `/dashboard/employees/${leave.value.employee.id}`,
  });
  isLoading.value = false;
});
</script>

<template>
  <div class="space-y-6" v-if="!isLoading">
    <UBreadcrumb :items="breadcrumbItems">
      <template #separator>
        <span class="mx-2 text-(--ui-text-muted)">/</span>
      </template>
    </UBreadcrumb>
    <div class="flex justify-between items-center">
      <h1 class="text-2xl font-bold">Edycja urlopu</h1>
      <div class="flex gap-4 items-center">
        <UButton label="Usuń urlop" color="error" @click="deleteLeave" />
        <UModal
          title="Zatwierdzanie urlopu"
          :description="`Czy napewno chcesz zatwierdzić urlop?`"
          :dismissible="false"
        >
          <UButton
            v-if="leave.isApproved === false"
            color="success"
            variant="solid"
            icon="i-heroicons-check"
            class="cursor-pointer"
            label="Zatwierdź urlop"
          />

          <template #footer>
            <UButton
              label="Zatwierdź urlop"
              color="success"
              @click="
                () => {
                  approveLeave();
                }
              "
            />
          </template>
        </UModal>
      </div>
    </div>

    <UCard class="bg-zinc-100 dark:bg-zinc-800">
      <UForm :state class="flex flex-col gap-4">
        <UFormField label="ID urlopu" name="leaveId">
          <UInput
            v-model="state.leaveId"
            disabled
            :ui="{ base: 'bg-zinc-100 dark:bg-zinc-950' }"
            class="cursor-not-allowed w-full"
          />
        </UFormField>
        <UFormField label="Pracownik" name="employee">
          <UInput
            :model-value="leave.employee.firstName + ' ' + leave.employee.lastName"
            disabled
            :ui="{ base: 'bg-zinc-100 dark:bg-zinc-950' }"
            class="cursor-not-allowed w-full"
          />
        </UFormField>
        <UFormField label="Początek urlopu" name="date">
          <UInput
            :model-value="new Date(leave.startDate).toLocaleDateString()"
            disabled
            :ui="{ base: 'bg-zinc-100 dark:bg-zinc-950' }"
            class="cursor-not-allowed w-full"
          />
        </UFormField>
        <UFormField label="Koniec urlopu" name="date">
          <UInput
            :model-value="new Date(leave.endDate).toLocaleDateString()"
            disabled
            :ui="{ base: 'bg-zinc-100 dark:bg-zinc-950' }"
            class="cursor-not-allowed w-full"
          />
        </UFormField>
      </UForm>
    </UCard>
  </div>
</template>
