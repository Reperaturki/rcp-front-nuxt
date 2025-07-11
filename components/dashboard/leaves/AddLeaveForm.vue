<script setup lang="ts">
import type { FormSubmitEvent } from "#ui/types";
import { FetchError } from "ofetch";
import { AddLeaveSchema, type AddLeaveRequest } from "~/types/schemas/leave";

const route = useRoute();
const api = useApi();
const toast = useToast();
const router = useRouter();
const errorHandler = useErrorHandler();
const selfClosingToast = useSelfClosingToast();

const isLoading = ref(false);

const employeeId = route.query.employeeId as string;

const state = reactive<Partial<AddLeaveRequest>>({
  date: `${new Date().getFullYear()}-${
    new Date().getMonth() < 9
      ? "0" + (new Date().getMonth() + 1)
      : new Date().getMonth() + 1
  }-${
    new Date().getDate() < 10
      ? "0" + new Date().getDate()
      : new Date().getDate()
  }`,
  employeeId: employeeId,
  hours: 0,
});

const isDeleting = ref(false);

const onKeyDown = (e: KeyboardEvent) => {
  isDeleting.value = e.key === "Backspace";
};

const onDateInput = (e: Event) => {
  const input = e.target as HTMLInputElement;
  let value = input.value.replace(/\D/g, "");

  if (value.length > 8) value = value.slice(0, 8);

  if (!isDeleting.value) {
    if (value.length >= 6) {
      value = `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6)}`;
    } else if (value.length >= 4) {
      value = `${value.slice(0, 4)}-${value.slice(4)}`;
    }
  }

  state.date = value;
  input.value = value;
};

const onSubmit = async (event: FormSubmitEvent<AddLeaveRequest>) => {
  event.preventDefault();
  selfClosingToast.dismiss();
  errorHandler.clearError();

  isLoading.value = true;

  try {
    await api.leave.add({
      date: event.data.date,
      employeeId: event.data.employeeId,
      hours: event.data.hours,
    });

    router.push(`/dashboard/employees/${employeeId}`);
  } catch (e: any) {
    if (e instanceof FetchError) {
      if (e.statusCode === 422) {
        toast.add({
          title: "Błąd dodawania urlopu dla pracownika",
          description: "Podane dane są błędne",
          color: "error",
          duration: 3000,
        });

        return;
      }

      if (e.statusCode === 403) {
        toast.add({
          title: "Bład dodawania urlopu dla pracownika",
          description:
            "Ilość godzin urlopu nie może przekraczać ilości godzin etatu",
          color: "error",
          duration: 3000,
        });

        return;
      }

      if (e.statusCode === 409) {
        toast.add({
          title: "Błąd dodawania urlopu dla pracownika",
          description: "Na wybrany dzień jest już przypisany urlop",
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
  } finally {
    isLoading.value = false;
  }
};
</script>

<template>
  <div class="w-full max-w-sm">
    <UCard class="bg-zinc-150 dark:bg-zinc-750">
      <template #header>Dodawanie urlopu</template>

      <UForm
        :schema="AddLeaveSchema"
        :state
        @submit="onSubmit"
        class="space-y-4"
      >
        <UFormField label="ID pracownika" name="employeeId">
          <UInput
            class="w-full cursor-not-allowed bg-zinc-150 dark:bg-zinc-800"
            disabled
            v-model="state.employeeId"
            type="text"
          />
        </UFormField>
        <UFormField label="Data urlopu" name="date">
          <UInput
            class="w-full bg-zinc-150 dark:bg-zinc-800"
            v-model="state.date"
            type="text"
            @input="onDateInput"
            @keydown="onKeyDown"
          />
        </UFormField>
        <UFormField label="Ilość godzin" name="hours">
          <UInput
            class="w-full bg-zinc-150 dark:bg-zinc-800"
            type="number"
            v-model="state.hours"
            min="1"
            max="24"
          />
        </UFormField>

        <div class="pt-2">
          <UButton type="submit" block :loading="isLoading">
            Dodaj urlop
          </UButton>
        </div>
      </UForm>
    </UCard>
  </div>
</template>
