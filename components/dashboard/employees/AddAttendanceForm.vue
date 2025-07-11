<script setup lang="ts">
import type { FormSubmitEvent } from "#ui/types";
import { FetchError } from "ofetch";
import type { RegisterAttendanceRequest } from "~/types/schemas/attendance";

definePageMeta({
  layout: "admin",
});

const api = useApi();
const toast = useToast();
const router = useRouter();
const route = useRoute();
const errorHandler = useErrorHandler();
const selfClosingToast = useSelfClosingToast();
const isLoading = ref(false);
const cardKey =
  typeof route.query.cardKey === "string" ? route.query.cardKey : "";
const firstName =
  typeof route.query.employeeFirstName === "string"
    ? route.query.employeeFirstName
    : "";
const lastName =
  typeof route.query.employeeLastName === "string"
    ? route.query.employeeLastName
    : "";
const fullName = `${firstName} ${lastName}`.trim();
const readerOptions = ref<{ label: string; id?: string }[]>([
  {
    label: "Wejściowy",
    id: undefined,
  },
  {
    label: "Wyjściowy",
    id: undefined,
  },
]);

const state = reactive<
  Partial<RegisterAttendanceRequest> & { date?: string; time?: string }
>({
  cardKey: cardKey,
  readerId: undefined,
  dateTimeRead: Date.now(),
  date: undefined,
  time: undefined,
});

onMounted(async () => {
  try {
    const readers = await api.cardReader.list({
      limit: 100,
      offset: 0,
    });

    readerOptions.value[0].id = readers.readers.find(
      (reader) => reader.type === "ENTRY"
    )?.id;

    readerOptions.value[1].id = readers.readers.find(
      (reader) => reader.type === "EXIT"
    )?.id;

    if (!readerOptions.value[0].id || !readerOptions.value[1].id) {
      toast.add({
        title: "Wystąpił błąd podczas pobierania czytników",
        description:
          "Musisz mieć co najmniej jeden czytnik wejściowy i wyjściowy aby manipulować obecnością ręcznie",
        color: "error",
        duration: 5000,
      });
    } else {
      state.readerId = readerOptions.value[0].id;
    }
  } catch (e: any) {
    if (e instanceof FetchError) {
      toast.add({
        title: "Wystąpił błąd podczas pobierania czytników",
        description: e.message,
        color: "error",
      });
    }
  }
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

const onSubmit = async (event: FormSubmitEvent<RegisterAttendanceRequest>) => {
  event?.preventDefault();
  selfClosingToast.dismiss();
  errorHandler.clearError();

  isLoading.value = true;

  try {
    state.dateTimeRead = new Date(`${state.date}T${state.time}`).getTime();
    console.log(state.dateTimeRead);

    if (
      !state.readerId ||
      !state.cardKey ||
      typeof state.dateTimeRead !== "number"
    ) {
      throw new Error("Missing required attendance data");
    }

    await api.attendance.registerEmployeeAttendance({
      readerId: state.readerId as string,
      cardKey: state.cardKey as string,
      dateTimeRead: state.dateTimeRead,
    });

    router.back();
  } catch (e: any) {
    if (e instanceof FetchError) {
      if (e.statusCode === 422) {
        toast.add({
          title: "Błąd dodawania obecności",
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
        <h1 class="text-xl font-bold text-center">Dodawanie obecności</h1>
        <h2 class="text-lg font-bold text-center">{{ fullName }}</h2>
      </template>

      <UForm :state="state" @submit="onSubmit" class="space-y-4">
        <UFormField label="Typ obecności" name="attendanceType">
          <USelect
            class="w-full bg-zinc-150 dark:bg-zinc-800"
            v-model="state.readerId"
            value-key="id"
            :items="readerOptions"
          />
        </UFormField>

        <UFormField
          :label="
            state.readerId === readerOptions[0].id
              ? 'Data wejścia'
              : 'Data wyjścia'
          "
          name="date"
        >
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

        <UFormField
          :label="
            state.readerId === readerOptions[0].id
              ? 'Godzina wejścia'
              : 'Godzina wyjścia'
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
            Dodaj obecność
          </UButton>
        </div>
      </UForm>
    </UCard>
  </div>
</template>
