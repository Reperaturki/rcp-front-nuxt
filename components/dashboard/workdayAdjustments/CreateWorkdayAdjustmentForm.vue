<script setup lang="ts">
import type { FormSubmitEvent } from "#ui/types";
import { FetchError } from "ofetch";
import {
  type CreateAdjustmentRequest,
  CreateAdjustmentSchema,
} from "~/types/schemas/workdayAdjustment";

definePageMeta({
  layout: "admin",
});

const api = useApi();
const toast = useToast();
const router = useRouter();
const errorHandler = useErrorHandler();
const selfClosingToast = useSelfClosingToast();

const isLoading = ref(false);

const typeOptions = [
  {
    label: "Późniejsze rozpoczęcie pracy",
    value: "LATE_START",
  },
  {
    label: "Wcześniejszy koniec pracy",
    value: "EARLY_END",
  },
];

const state = reactive<Partial<CreateAdjustmentRequest>>({
  date: `${new Date().getFullYear()}-${
    new Date().getMonth() < 9
      ? "0" + (new Date().getMonth() + 1)
      : new Date().getMonth() + 1
  }-${
    new Date().getDate() < 10
      ? "0" + new Date().getDate()
      : new Date().getDate()
  }`,
  reason: "",
  time: "",
  type: typeOptions[0].value,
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

const onTimeInput = (e: Event) => {
  const input = e.target as HTMLInputElement;
  let value = input.value.replace(/\D/g, "");

  if (value.length > 5) value = value.slice(0, 5);

  if (!isDeleting.value) {
    if (value.length >= 2) {
      value = `${value.slice(0, 2)}:${value.slice(2)}`;
    }
  }

  state.time = value;
  input.value = value;
};

const onSubmit = async (event: FormSubmitEvent<CreateAdjustmentRequest>) => {
  event.preventDefault();
  selfClosingToast.dismiss();
  errorHandler.clearError();

  isLoading.value = true;

  try {
    await api.workdayAdjustment.create({
      date: event.data.date,
      time: event.data.time,
      reason: event.data.reason,
      type: event.data.type,
    });

    router.push("/dashboard/workday-adjustments");
  } catch (e: any) {
    if (e instanceof FetchError) {
      if (e.statusCode === 422) {
        toast.add({
          title: "Błąd dodawania dostosowania dnia pracy",
          description: "Podane dane są błędne",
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
      <template #header>
        <h1 class="text-xl font-bold text-center">
          Dodawanie dostosowania dnia pracy
        </h1>
      </template>

      <UForm
        :schema="CreateAdjustmentSchema"
        :state
        @submit="onSubmit"
        class="space-y-4"
      >
        <UFormField label="Powód (opcjonalnie)" name="reason">
          <UInput
            class="w-full bg-zinc-150 dark:bg-zinc-800"
            v-model="state.reason"
            :ui="{ base: 'bg-zinc-100 dark:bg-zinc-950' }"
          />
        </UFormField>
        <UFormField label="Data" name="date">
          <UInput
            v-model="state.date"
            placeholder="YYYY-MM-DD"
            :ui="{ base: 'bg-zinc-100 dark:bg-zinc-950' }"
            maxlength="10"
            class="w-full bg-zinc-150 dark:bg-zinc-800"
            @input="onDateInput"
            @keydown="onKeyDown"
          />
        </UFormField>
        <UFormField label="Typ" name="type">
          <USelect
            :items="typeOptions"
            v-model="state.type"
            class="w-full bg-zinc-150 dark:bg-zinc-800"
          />
        </UFormField>
        <UFormField
          :label="
            state.type === 'LATE_START'
              ? 'Godzina rozpoczęcia pracy'
              : 'Godzina zakończenia pracy'
          "
          name="time"
        >
          <UInput
            v-model="state.time"
            placeholder="HH:mm"
            :ui="{ base: 'bg-zinc-100 dark:bg-zinc-950' }"
            maxlength="5"
            class="w-full bg-zinc-150 dark:bg-zinc-800"
            @input="onTimeInput"
            @keydown="onKeyDown"
          />
        </UFormField>

        <div class="pt-2">
          <UButton type="submit" block :loading="isLoading">
            Dodaj dostosowanie dnia pracy
          </UButton>
        </div>
      </UForm>
    </UCard>
  </div>
</template>
