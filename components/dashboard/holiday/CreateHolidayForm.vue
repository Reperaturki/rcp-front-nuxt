<script setup lang="ts">
import type { FormSubmitEvent } from "#ui/types";
import { FetchError } from "ofetch";
import {
  type AddHolidayRequest,
  AddHolidaySchema,
} from "~/types/schemas/holiday";

definePageMeta({
  layout: "admin",
});

const api = useApi();
const toast = useToast();
const router = useRouter();
const errorHandler = useErrorHandler();
const selfClosingToast = useSelfClosingToast();

const isLoading = ref(false);

const state = reactive<Partial<AddHolidayRequest>>({
  date: `${new Date().getFullYear()}-${
    new Date().getMonth() < 9
      ? "0" + (new Date().getMonth() + 1)
      : new Date().getMonth() + 1
  }-${
    new Date().getDate() < 10
      ? "0" + new Date().getDate()
      : new Date().getDate()
  }`,
  isFixed: false,
  name: "",
});

const isDeleting = ref(false);

const onKeyDown = (e: KeyboardEvent) => {
  isDeleting.value = e.key === "Backspace";
};

const onDateInput = (e: Event) => {
  const input = e.target as HTMLInputElement;
  let value = input.value.replace(/\D/g, ""); // usuń wszystko poza cyframi

  if (value.length > 8) value = value.slice(0, 8);

  // dodaj separator '-' w odpowiednich miejscach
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

const onSubmit = async (event: FormSubmitEvent<AddHolidayRequest>) => {
  event.preventDefault();
  selfClosingToast.dismiss();
  errorHandler.clearError();

  isLoading.value = true;

  try {
    await api.holiday.add({
      date: event.data.date,
      isFixed: event.data.isFixed,
      name: event.data.name,
    });

    router.push("/dashboard/holidays");
  } catch (e: any) {
    if (e instanceof FetchError) {
      if (e.statusCode === 422) {
        toast.add({
          title: "Błąd dodawania dnia wolnego",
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
        <h1 class="text-xl font-bold text-center">Dodawanie dnia wolnego</h1>
      </template>

      <UForm
        :schema="AddHolidaySchema"
        :state
        @submit="onSubmit"
        class="space-y-4"
      >
        <UFormField label="Nazwa dnia wolnego" name="name">
          <UInput
            class="w-full bg-zinc-150 dark:bg-zinc-800"
            v-model="state.name"
            type="text"
          />
        </UFormField>
        <UFormField label="Data" name="date">
          <UInput
            v-model="state.date"
            placeholder="YYYY-MM-DD"
            maxlength="10"
            class="w-full bg-zinc-150 dark:bg-zinc-800"
            @input="onDateInput"
            @keydown="onKeyDown"
          />
        </UFormField>

        <div class="pt-2">
          <UButton type="submit" block :loading="isLoading">
            Dodaj dzień wolny
          </UButton>
        </div>
      </UForm>
    </UCard>
  </div>
</template>
