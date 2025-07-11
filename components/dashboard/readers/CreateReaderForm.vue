<script setup lang="ts">
import type { FormSubmitEvent } from "#ui/types";
import {
  CreateCardReaderSchema,
  type CreateCardReaderRequest,
} from "~/types/schemas/cardReader";
import { FetchError } from "ofetch";

definePageMeta({
  layout: "admin",
});

const api = useApi();
const toast = useToast();
const router = useRouter();
const errorHandler = useErrorHandler();
const selfClosingToast = useSelfClosingToast();

const isLoading = ref(false);

const allowedTypes = ref([
  {
    label: "Wejściowy",
    value: "ENTRY",
  },
  {
    label: "Wyjściowy",
    value: "EXIT",
  },
  {
    label: "Obustronny",
    value: "BOTH",
  },
]);

const state = reactive<Partial<CreateCardReaderRequest>>({
  name: "",
  type: "",
});

const onSubmit = async (event: FormSubmitEvent<CreateCardReaderRequest>) => {
  event.preventDefault();
  selfClosingToast.dismiss();
  errorHandler.clearError();

  isLoading.value = true;

  try {
    await api.cardReader.create({
      name: event.data.name,
      type: event.data.type,
    });

    router.push("/dashboard/readers");
  } catch (e: any) {
    if (e instanceof FetchError) {
      if (e.statusCode === 422) {
        toast.add({
          title: "Błąd tworzenia czytnika",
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
        <h1 class="text-xl font-bold text-center">Dodawanie czytnika</h1>
      </template>

      <UForm
        :schema="CreateCardReaderSchema"
        :state
        @submit="onSubmit"
        class="space-y-4"
      >
        <UFormField label="Nazwa" name="name">
          <UInput class="w-full" v-model="state.name" type="text" />
        </UFormField>

        <UFormField label="Typ" name="type">
          <USelect class="w-full" v-model="state.type" :items="allowedTypes" />
        </UFormField>

        <div class="pt-2">
          <UButton
            label="Dodaj czytnik"
            block
            :loading="isLoading"
            type="submit"
          />
        </div>
      </UForm>
    </UCard>
  </div>
</template>
