<script setup lang="ts">
import type { BreadcrumbItem, FormSubmitEvent } from '#ui/types';
import { FetchError } from 'ofetch';
import {
  UpdateCardReaderSchema,
  type UpdateCardReaderRequest,
} from '~/types/schemas/cardReader';

//******META*********
definePageMeta({ layout: 'admin' });

//******VARIABLES/STATES*********
const route = useRoute();
const readerId = route.params.reader as string;
const api = useApi();
const reader = ref<any>(null);
const isLoading = ref(true);
const editable = ref(false);
const router = useRouter();
const toast = useToast();
const breadcrumbItems: BreadcrumbItem[] = [
  {
    label: 'Panel administracyjny',
    to: '/dashboard',
  },
  {
    label: 'Czytniki',
    to: '/dashboard/readers',
  },
];
const allowedTypes = ref([
  {
    label: 'Wejściowy',
    value: 'ENTRY',
  },
  {
    label: 'Wyjściowy',
    value: 'EXIT',
  },
  {
    label: 'Obustronny',
    value: 'BOTH',
  },
]);
const updateReaderState = reactive<UpdateCardReaderRequest>({
  readerId: readerId,
  name: '',
  type: 'ENTRY',
});

//******FUNCTIONS*********
const fetchReader = async () => {
  reader.value = await api.cardReader.getById({ readerId }); // zakładam że masz getOne
  breadcrumbItems.push({
    label: `${reader.value.name}`,
    to: `/dashboard/readers/${reader.value.id}`,
  });
  isLoading.value = false;

  updateReaderState.name = reader.value.name;
  updateReaderState.type = reader.value.type;
};
const deleteReader = async (): Promise<void> => {
  await api.cardReader.delete({ readerId });
  router.push('/dashboard/readers');
};
const cancelEdit = () => {
  updateReaderState.name = reader.value.name;
  updateReaderState.type = reader.value.type;

  editable.value = false;
};
const onSubmit = async (event: FormSubmitEvent<UpdateCardReaderRequest>) => {
  event.preventDefault();
  try {
    await api.cardReader.update({
      readerId: updateReaderState.readerId,
      name: updateReaderState.name,
      type: updateReaderState.type,
    });

    editable.value = false;

    await fetchReader();

    toast.add({
      title: 'Sukces',
      description: 'Dane czytnika zostały zaktualizowane poprawnie.',
      color: 'success',
      duration: 3000,
    });
  } catch (e: any) {
    if (e instanceof FetchError) {
      if (e.statusCode === 422) {
        toast.add({
          title: 'Błąd edycji danych pracownika',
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
  fetchReader();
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
      <h1 class="text-2xl font-bold">Szczegóły czytnika</h1>
      <UModal
        title="Usuwanie czytnika"
        description="Czy napewno chcesz usunąć czytnik?"
        :dismissible="false"
      >
        <UButton label="Usuń czytnik" color="error" />

        <template #footer>
          <UButton
            label="Usuń czytnik"
            icon="i-heroicons-x-mark"
            color="error"
            @click="deleteReader"
          />
        </template>
      </UModal>
    </div>

    <UCard class="bg-zinc-100 dark:bg-zinc-800">
      <template #header>
        <div class="flex justify-between items-center">
          <span class="text-lg font-bold">Dane czytnika</span>
          <UButton
            icon="i-heroicons-pencil-square"
            @click="editable = !editable"
            color="primary"
          >
            Edytuj dane
          </UButton>
        </div>
      </template>
      <UForm
        :schema="UpdateCardReaderSchema"
        :state="updateReaderState"
        @submit="onSubmit"
        class="flex flex-col gap-4"
      >
        <UFormField label="ID" name="readerId">
          <UInput
            v-model="updateReaderState.readerId"
            disabled
            :ui="{ base: 'bg-zinc-100 dark:bg-zinc-950' }"
            class="cursor-not-allowed w-full"
          />
        </UFormField>
        <UFormField label="Nazwa" name="name">
          <UInput
            v-model="updateReaderState.name"
            :disabled="!editable"
            :ui="{ base: 'bg-zinc-100 dark:bg-zinc-950' }"
            :class="[{ 'cursor-not-allowed': !editable }, 'w-full']"
          />
        </UFormField>
        <UFormField label="Typ" name="type">
          <USelect
            v-model="updateReaderState.type"
            :disabled="!editable"
            value-key="value"
            :items="allowedTypes"
            :ui="{ base: 'bg-zinc-100 dark:bg-zinc-950' }"
            :class="[{ 'cursor-not-allowed': !editable }, 'w-full']"
          />
        </UFormField>
        <UFormField label="Utworzono" name="createdAt">
          <UInput
            :model-value="new Date(reader.createdAt).toLocaleString('pl-PL')"
            disabled
            :ui="{ base: 'bg-zinc-100 dark:bg-zinc-950' }"
            class="cursor-not-allowed w-full"
          />
        </UFormField>
        <template v-if="editable">
          <div class="flex gap-2">
            <UButton
              @click="cancelEdit"
              color="error"
              icon="i-heroicons-x-mark"
              label="Anuluj"
            />
            <UButton
              color="primary"
              icon="i-heroicons-check"
              label="Zapisz zmiany"
              type="submit"
            />
          </div>
        </template>
      </UForm>
    </UCard>
  </div>
</template>
