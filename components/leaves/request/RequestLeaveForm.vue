<script setup lang="ts">
import { CalendarDate } from '@internationalized/date';
import { pl } from '@nuxt/ui/locale';
import { id } from 'date-fns/locale';
import { FetchError } from 'ofetch';

//******HOOKS*********
const api = useApi();
const session = useSessionStore();
const toast = useToast();

//******VARIABLES/STATES*********
const employees = ref<{ id: string; label: string }[]>([]);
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

//******FUNCTIONS*********
const fetchDepartmentEmployees = async () => {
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
    const data = await api.employee.getByDepartment({
      departmentId: session.session.department.id,
    });

    if (data.employees) {
      data.employees.map((element) => {
        const employee = {
          id: element.id,
          label: `${element.firstName} ${element.lastName}`,
        };

        employees.value.push(employee);
      });
    } else {
      toast.add({
        title: 'Wystąpił błąd',
        description: `Brak pracowników przypisanych do działu obecnie zalogowanego użytkownika`,
        color: 'error',
        duration: 5000,
      });
    }
    try {
    } catch (e: any) {
      if (e instanceof FetchError) {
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
};
onMounted(async () => {
  await fetchDepartmentEmployees();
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
