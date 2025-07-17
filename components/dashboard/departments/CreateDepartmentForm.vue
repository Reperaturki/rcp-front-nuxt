<script setup lang="ts">
import type { FormSubmitEvent } from '#ui/types';
import { FetchError } from 'ofetch';
import {
  CreateEmployeeSchema,
  type CreateEmployeeRequest,
} from '../../../types/schemas/employee';
import {
  CreateDepartmentSchema,
  type CreateDepartmentRequest,
} from '~/types/schemas/department';

const api = useApi();
const toast = useToast();
const router = useRouter();
const errorHandler = useErrorHandler();
const selfClosingToast = useSelfClosingToast();

const isLoading = ref(false);

const state = reactive<Partial<CreateDepartmentRequest>>({
  name: '',
});

const onSubmit = async (event: FormSubmitEvent<CreateDepartmentRequest>) => {
  event?.preventDefault();
  selfClosingToast.dismiss();
  errorHandler.clearError();

  isLoading.value = true;

  try {
    await api.department.create({
      name: state.name as string,
    });

    router.push('/dashboard/departments');
  } catch (e: any) {
    if (e instanceof FetchError) {
      if (e.statusCode === 422) {
        toast.add({
          title: 'Błąd dodawania oddziału',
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
  } finally {
    isLoading.value = false;
  }
};
</script>

<template>
  <div class="w-full max-w-sm">
    <UCard class="bg-zinc-150 dark:bg-zinc-750">
      <template #header>
        <h1 class="text-xl font-bold text-center">Dodawanie oddziału</h1>
      </template>

      <UForm
        :schema="CreateDepartmentSchema"
        :state="state"
        @submit="onSubmit"
        class="space-y-4"
      >
        <UFormField label="Nazwa" name="name">
          <UInput
            class="w-full bg-zinc-150 dark:bg-zinc-800"
            v-model="state.name"
            type="text"
          />
        </UFormField>
        <div class="pt-2">
          <UButton type="submit" block :loading="isLoading"> Dodaj oddział </UButton>
        </div>
      </UForm>
    </UCard>
  </div>
</template>
