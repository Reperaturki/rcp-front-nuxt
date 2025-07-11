<script setup lang="ts">
import type { FormSubmitEvent } from "#ui/types";
import { FetchError } from "ofetch";
import {
  SetPreferredWorkingHoursSchema,
  type SetPreferredWorkingHoursRequest,
} from "~/types/schemas/employment";

definePageMeta({
  layout: "admin",
});

const route = useRoute();
const api = useApi();
const toast = useToast();
const router = useRouter();
const errorHandler = useErrorHandler();
const selfClosingToast = useSelfClosingToast();

const isLoading = ref(false);

const employeeId = route.query.employeeId as string;

const state = reactive<Partial<SetPreferredWorkingHoursRequest>>({
  employeeId: employeeId,
  startTime: "08:00",
  startDate: `${new Date().getFullYear()}-${
    new Date().getMonth() < 9
      ? "0" + (new Date().getMonth() + 1)
      : new Date().getMonth() + 1
  }-${
    new Date().getDate() < 10
      ? "0" + new Date().getDate()
      : new Date().getDate()
  }`,
  endDate: null,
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

  state.startDate = value;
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

  state.startTime = value;
  input.value = value;
};

const onSubmit = async (
  event: FormSubmitEvent<SetPreferredWorkingHoursRequest>
) => {
  console.log("benc");
  event.preventDefault();
  selfClosingToast.dismiss();
  errorHandler.clearError();

  isLoading.value = true;

  try {
    await api.employment.setPreferredWorkingHoursForEmployee({
      employeeId: event.data.employeeId,
      startTime: event.data.startTime,
      startDate: event.data.startDate,
      endDate: event.data.endDate,
    });

    router.push(`/dashboard/employees/${employeeId}`);
  } catch (e: any) {
    if (e instanceof FetchError) {
      if (e.statusCode === 422) {
        toast.add({
          title: "Błąd przypisywania godziny rozpoczęcia pracy dla pracownika",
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
    <!-- <UButton @click="onSubmit" label="Test" /> -->
    <UCard class="bg-zinc-150 dark:bg-zinc-750">
      <template #header>Zmiana godzin rozpoczęcia pracy</template>

      <UForm :state @submit="onSubmit" class="space-y-4">
        <UFormField label="ID Pracownika" name="employeeId">
          <UInput
            class="w-full bg-zinc-150 dark:bg-zinc-800 cursor-not-allowed"
            v-model="state.employeeId"
            type="text"
            disabled
          />
        </UFormField>
        <UFormField label="Godzina rozpoczęcia pracy" name="startTime">
          <UInput
            class="w-full bg-zinc-150 dark:bg-zinc-800"
            v-model="state.startTime"
            @input="onTimeInput"
            @keydown="onKeyDown"
            placeholder="HH:mm"
            maxlength="5"
          />
        </UFormField>
        <UFormField label="Od kiedy zmiana obowiązuje?" name="startDate">
          <UInput
            class="w-full bg-zinc-150 dark:bg-zinc-800"
            v-model="state.startDate"
            @input="onDateInput"
            @keydown="onKeyDown"
            placeholder="YYYY-MM-DD"
            maxlength="10"
          />
        </UFormField>
        <UFormField
          label="Do kiedy zmiana obowiązuje?"
          name="endDate"
          style="display: none"
        >
          <UInput v-model="state.endDate" />
        </UFormField>

        <div class="pt-2">
          <UButton type="submit" block :loading="isLoading">
            Zapisz nowe godziny
          </UButton>
        </div>
      </UForm>
    </UCard>
  </div>
</template>
