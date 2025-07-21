<script setup lang="ts">
import { CalendarDate } from '@internationalized/date';
import { pl } from '@nuxt/ui/locale';
import { id } from 'date-fns/locale';
import { FetchError } from 'ofetch';

const api = useApi();
const session = useSessionStore();
const toast = useToast();

const state = reactive<
  Partial<{ employeeId: string; startingDate: string; endingDate: string }>
>({
  employeeId: '',
  startingDate: '',
  endingDate: '',
});

const modelValue = shallowRef({
  start: undefined,
  end: undefined,
});

const employees = ref<{ id: string; label: string }[]>([]);

onMounted(async () => {
  console.log(!session.session?.department);

  if (!session.session?.department) {
    toast.add({
      title:
        'Konto na którym jesteś zalogowany nie jest przypisane do żadnego działu!',
      description:
        'Będzie ono nieaktywne dopóki nie zostanie przypisane do oddziału firmy!',
      color: 'error',
      duration: 15000,
    });
  } else {
    try {
      const data = await api.employee.getByDepartment({
        departmentId: session.session.department.id,
      });

      data.employees.map((element) => {
        const employee = {
          id: element.id,
          label: `${element.firstName} ${element.lastName}`,
        };

        employees.value.push(employee);
      });
    } catch (e: any) {
      if (e instanceof FetchError) {
        console.log(e.statusCode, e.response?._data);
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
    }
  }
});
</script>

<template>
  <UForm :state="state" class="space-y-8">
    <UFormField label="Data urlopu" name="email">
      <UApp>
        <UCalendar v-model="modelValue" class="p-2" :number-of-months="2" range />
      </UApp>
    </UFormField>
    <UFormField label="Pracownik" name="departmentId">
      <USelect
        v-model="state.employeeId"
        :items="employees"
        value-key="id"
        class="w-full"
      />
    </UFormField>

    <div class="pt-2">
      <UButton type="submit" block> Wyślij zgłoszenie </UButton>
    </div>
  </UForm>
</template>
