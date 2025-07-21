<script setup lang="ts">
import type { FormSubmitEvent } from '#ui/types';
import { FetchError } from 'ofetch';
import { CreateInviteSchema, type CreateInviteRequest } from '~/types/schemas/auth';

//******HOOKS*********
const api = useApi();
const toast = useToast();
const router = useRouter();
const errorHandler = useErrorHandler();
const selfClosingToast = useSelfClosingToast();

//******VARIABLES/STATES*********
const isLoading = ref(false);
const roles = ref<{ id: string; label: string }[]>([]);
const state = reactive<Partial<CreateInviteRequest>>({
  email: '',
  roleId: '',
});

//******FUNCTIONS*********
const fetchRoles = async () => {
  try {
    const result = await api.roles.getAll();

    roles.value = result.roles.map((dept) => ({
      id: dept.id,
      label: dept.name,
    }));
  } catch (e: any) {
    if (e instanceof FetchError) {
      toast.add({
        title: 'Wystąpił błąd podczas pobierania roli',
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

const onSubmit = async (event: FormSubmitEvent<CreateInviteRequest>) => {
  event.preventDefault();
  selfClosingToast.dismiss();
  errorHandler.clearError();

  isLoading.value = true;

  try {
    await api.auth.createInvite({
      email: event.data.email,
      roleId: event.data.roleId,
    });

    toast.add({
      title: 'Zaproszenie wysłane',
      description: `Na adres ${event.data.email} zostały wysłane dalsze instrukcje.`,
      color: 'info',
      duration: 5000,
    });

    router.push('/dashboard/invites');
  } catch (e: any) {
    if (e instanceof FetchError) {
      if (e.statusCode === 409) {
        toast.add({
          title: 'Nie można wysłać zaproszenia',
          description: `Zaproszenie dla ${event.data.email} już istnieje.`,
          color: 'error',
          duration: 3000,
        });
        return;
      }

      toast.add({
        title: 'Wystąpił błąd',
        description: `${e.statusCode}: ${e.response?._data.message}`,
        color: 'error',
        duration: 3000,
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

onMounted(async () => {
  await fetchRoles();
});
</script>

<template>
  <div class="w-full max-w-sm">
    <UCard class="bg-zinc-150 dark:bg-zinc-750">
      <template #header>
        <h1 class="text-xl font-bold text-center">Zaproś użytkownika</h1>
      </template>

      <UForm
        :schema="CreateInviteSchema"
        :state
        class="space-y-4"
        @submit="onSubmit"
      >
        <UFormField label="Email" name="email">
          <UInput
            type="email"
            v-model="state.email"
            class="w-full"
            :ui="{ base: 'bg-zinc-100 dark:bg-zinc-950' }"
          />
        </UFormField>
        <UFormField label="Rola (uprawnienia)" name="departmentId">
          <USelect
            v-model="state.roleId"
            value-key="id"
            :items="roles"
            class="w-full"
          />
        </UFormField>

        <div class="pt-2">
          <UButton type="submit" block :loading="isLoading">
            Wyślij zaproszenie
          </UButton>
        </div>
      </UForm>
    </UCard>
  </div>
</template>
