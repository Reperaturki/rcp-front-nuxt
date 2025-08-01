<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui/.';
import { format } from 'date-fns';
import { pl } from '@nuxt/ui/locale';
import { FetchError } from 'ofetch';
import {
  RequestForLeaveSchema,
  type RequestForLeaveRequest,
} from '~/types/schemas/leave';
import { today } from '@internationalized/date';
import { LeaveTypes, LeaveTypesValues } from '~/constants/leaveTypes';

//******HOOKS*********
const api = useApi();
const session = useSessionStore();
const toast = useToast();

//******VARIABLES/STATES*********
const employees = ref<{ id: string; label: string }[]>([]);
const currentDateFormatted = today('Europe/Warsaw').subtract({ days: 7 });
const state = reactive<RequestForLeaveRequest>({
  employeeId: '',
  startDate: '',
  endDate: '',
  newType: LeaveTypes.VACATION,
  reason: '',
});
const selectedDates = shallowRef({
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
const onSubmit = async (event: FormSubmitEvent<RequestForLeaveRequest>) => {
  event?.preventDefault();

  try {
    if (!selectedDates.value.start || !selectedDates.value.end) {
      toast.add({
        title: 'Wymagane daty',
        description: 'Wybierz początkową i końcową datę urlopu',
        color: 'error',
        duration: 5000,
      });
      return;
    }

    state.startDate = format(selectedDates.value.start as Date, 'yyyy-MM-dd');
    state.endDate = format(selectedDates.value.end as Date, 'yyyy-MM-dd');

    const parsed = RequestForLeaveSchema.safeParse(state);
    if (!parsed.success) {
      toast.add({
        title: 'Podano nieprawidłowe dane',
        description: 'Upewnij się że uzupełniłeś wszystkie pola prawidłowo',
        color: 'error',
        duration: 5000,
      });
      return;
    }

    await api.leave.request({
      employeeId: event.data.employeeId,
      startDate: state.startDate,
      endDate: state.endDate,
      newType: state.newType,
      reason: state.reason,
    });

    state.employeeId = '';
    state.endDate = '';
    state.startDate = '';

    selectedDates.value.end = undefined;
    selectedDates.value.start = undefined;

    toast.add({
      title: 'Wniosek o urlop wysłany',
      description: 'Zgłoszenie urlopu zostało wysłane prawidłowo',
      color: 'success',
      duration: 5000,
    });

    setTimeout(() => {
      window.location.reload();
    }, 5000);
  } catch (e: any) {
    if (e instanceof FetchError) {
      if (e.statusCode === 422) {
        toast.add({
          title: 'Błąd podczas wysyłania wniosku o urlop',
          description: 'Podane dane są błędne',
          color: 'error',
          duration: 5000,
        });

        return;
      } else if (e.statusCode === 403) {
        toast.add({
          title: 'Błąd podczas wysyłania wniosku o urlop',
          description:
            'Wybrany użytkownik nie ma przypisanego żadnego ETATU nie można utworzyć dla niego wniosku o urlop.',
          color: 'error',
          duration: 10000,
        });

        return;
      } else if (e.statusCode === 409) {
        toast.add({
          title: 'Błąd podczas wysyłania wniosku o urlop',
          description:
            'Użytkownik posiada inny, aktywny wniosek o urlop, który koliduje z podanymi datami',
          color: 'error',
          duration: 10000,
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
      duration: 5000,
    });
  }
};
onMounted(async () => {
  await fetchDepartmentEmployees();
});
</script>

<template>
  <UForm @submit="onSubmit" :state="state" class="space-y-8">
    <UFormField label="Data urlopu" name="email">
      <UApp :locale="pl">
        <UCalendar
          v-model="selectedDates"
          class="p-2"
          :min-value="currentDateFormatted"
          :number-of-months="2"
          range
        />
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
    <UFormField label="Typ" name="newType">
      <USelect
        v-model="state.newType"
        value-key="value"
        :items="LeaveTypesValues"
        class="w-full"
      />
    </UFormField>
    <UFormField
      v-if="state.newType === LeaveTypes.BEREAVEMENT"
      label="Powód"
      name="reason"
    >
      <UTextarea
        class="w-full"
        placeholder="Podaj powód urlopu"
        v-model="state.reason"
      />
    </UFormField>

    <div class="pt-2">
      <UButton type="submit" block> Wyślij zgłoszenie </UButton>
    </div>
  </UForm>
</template>
