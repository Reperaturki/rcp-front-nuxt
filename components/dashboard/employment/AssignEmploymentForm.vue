<script setup lang="ts">
import type { FormSubmitEvent } from "#ui/types";
import {
  AssignEmploymentSchema,
  type AssignEmploymentRequest,
} from "~/types/schemas/employment";
import { FetchError } from "ofetch";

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

const query = route.query;
const employeeId = ref<string>(query.employeeId as string);
const employmentTypes = ref<any[]>([]);
const employmentTypesOptions = computed(() =>
  employmentTypes.value.map((type) => {
    return {
      label: type.name,
      value: type.id,
    };
  })
);

type AssignEmploymentState = {
  employeeId: string;
  employmentTypeId: string;
  startDate: string;
  endDate: null;
};

const state = reactive<Partial<AssignEmploymentState>>({
  employeeId: employeeId.value,
  employmentTypeId: "",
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

const onSubmit = async (event: FormSubmitEvent<AssignEmploymentState>) => {
  console.log("submited");
  selfClosingToast.dismiss();
  errorHandler.clearError();

  isLoading.value = true;

  try {
    console.log("is it assigning");

    await api.employment.assignToEmployee({
      employeeId: event.data.employeeId,
      employmentTypeId: event.data.employmentTypeId,
      startDate: event.data.startDate,
      endDate: event.data.endDate,
    });

    router.push(`/dashboard/employees/${employeeId.value}`);
  } catch (e: any) {
    if (e instanceof FetchError) {
      if (e.statusCode === 422) {
        toast.add({
          title: "Błąd przypisywania etatu dla pracownika",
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

onMounted(async () => {
  const response = await api.employment.getAllType();
  employmentTypes.value = response.employmentTypes;
});
</script>

<template>
  <div class="w-full max-w-sm">
    <UCard class="bg-zinc-150 dark:bg-zinc-750">
      <template #header>Przypisywanie etatu dla pracownika</template>

      <UForm
        :schema="AssignEmploymentSchema"
        :state
        @submit="onSubmit"
        class="space-y-4"
      >
        <UFormField label="ID Pracownika" name="employeeId">
          <UInput
            class="w-full bg-zinc-150 dark:bg-zinc-800 cursor-not-allowed"
            v-model="state.employeeId"
            type="text"
            disabled
          />
        </UFormField>
        <UFormField label="Etat" name="employmentTypeId">
          <USelect
            :items="employmentTypesOptions"
            v-model="state.employmentTypeId"
            class="w-full bg-zinc-150 dark:bg-zinc-800"
          />
        </UFormField>
        <UFormField label="Data rozpoczęcia" name="startDate">
          <UInput
            v-model="state.startDate"
            placeholder="YYYY-MM-DD"
            maxlength="10"
            class="w-full bg-zinc-150 dark:bg-zinc-800"
            @input="onDateInput"
            @keydown="onKeyDown"
          />
        </UFormField>

        <div class="pt-2">
          <UButton type="submit" block :loading="isLoading">
            Przypisz etat
          </UButton>
        </div>
      </UForm>
    </UCard>
  </div>
</template>
