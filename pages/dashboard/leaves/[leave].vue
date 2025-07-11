<script setup lang="ts">
import { type UpdateLeaveRequest } from "~/types/schemas/leave";
import type { FormSubmitEvent, BreadcrumbItem } from "#ui/types";
import { FetchError } from "ofetch";

definePageMeta({
  layout: "admin",
});

const route = useRoute();
const router = useRouter();
const api = useApi();
const toast = useToast();

const isLoading = ref(true);
const leaveId = route.params.leave as string;
const leave = ref<any>(null);

const state = reactive<Partial<UpdateLeaveRequest>>({
  leaveId,
  hours: 0,
});

const breadcrumbItems: BreadcrumbItem[] = [
  {
    label: "Panel administracyjny",
    to: "/dashboard",
  },
  {
    label: "Pracownicy",
    to: "/dashboard/employees",
  },
  // {
  //   label: leave.value.employee.firstName + leave.value.employee.lastName,
  //   to: `/dashboard/employees/${leave.value.employee.id}`,
  // },
  {
    label: "Urlop",
    to: `/dashboard/leaves/${leaveId}`,
  },
];

const deleteLeave = async () => {
  await api.leave.delete({ leaveId });
  router.push(`/dashboard/employees/${leave.value.employee.id}`);
};

const onSubmit = async (event: FormSubmitEvent<UpdateLeaveRequest>) => {
  event.preventDefault();

  try {
    await api.leave.update({
      hours: event.data.hours,
      leaveId: event.data.leaveId,
    });

    router.push(`/dashboard/employees/${leave.value.employee.id}`);
  } catch (e: any) {
    if (e instanceof FetchError) {
      if (e.statusCode === 403) {
        toast.add({
          title: "Błąd edycji urlopu",
          description:
            "Nie można przypisać więcej godzin urlopu niż godzin etatu",
          color: "error",
          duration: 3000,
        });

        return;
      }

      toast.add({
        title: "Wystąpił błąd",
        description: e.message,
        color: "error",
      });
      return;
    }

    toast.add({
      title: e?.statusMessage || "Błąd połączenia",
      description: e?.data?.message || "Coś poszło nie tak",
      color: "error",
      duration: 3000,
    });
  }
};

onMounted(async () => {
  leave.value = await api.leave.getById({ leaveId });
  state.hours = leave.value.hours;
  breadcrumbItems.splice(2, 0, {
    label: leave.value.employee.firstName + " " + leave.value.employee.lastName,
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
    <div class="flex justify-between">
      <h1 class="text-2xl font-bold">Edycja urlopu</h1>
      <UButton label="Usuń urlop" color="error" @click="deleteLeave" />
    </div>

    <UCard class="bg-zinc-100 dark:bg-zinc-800">
      <UForm :state @submit="onSubmit" class="flex flex-col gap-4">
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
            :model-value="
              leave.employee.firstName + ' ' + leave.employee.lastName
            "
            disabled
            :ui="{ base: 'bg-zinc-100 dark:bg-zinc-950' }"
            class="cursor-not-allowed w-full"
          />
        </UFormField>
        <UFormField label="Data" name="date">
          <UInput
            :model-value="new Date(leave.date).toLocaleDateString()"
            disabled
            :ui="{ base: 'bg-zinc-100 dark:bg-zinc-950' }"
            class="cursor-not-allowed w-full"
          />
        </UFormField>
        <UFormField label="Godziny urlopu" name="hours">
          <UInput
            class="w-full"
            v-model="state.hours"
            :ui="{ base: 'bg-zinc-100 dark:bg-zinc-950' }"
            type="number"
            min="1"
            max="24"
          />
        </UFormField>

        <div class="pt-2 w-full">
          <UButton type="submit" block :loading="isLoading">
            Zaktualizuj urlop
          </UButton>
        </div>
      </UForm>
    </UCard>
  </div>
</template>
