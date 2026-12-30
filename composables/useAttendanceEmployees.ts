import type { GetAllEmployeesResponse } from '~/types/models/employee';
import { fetchAllEmployees } from '~/utils/fetchAllEmployees';

export function useAttendanceEmployees() {
  const api = useApi();
  const employees = ref<GetAllEmployeesResponse['employees']>([]);
  const employeesSelectItems = computed(() =>
    employees.value.map(({ id, firstName, lastName }) => ({
      label: firstName + ' ' + lastName,
      value: id,
    }))
  );

  const fetchEmployees = async () => {
    try {
      const staff = await fetchAllEmployees(api.employee);
      employees.value = staff.sort((a, b) =>
        a.lastName.localeCompare(b.lastName, 'pl') || a.firstName.localeCompare(b.firstName, 'pl')
      );
    } catch (e) {
      useFetchErrorHandler('Pracownicy', e);
    }
  };

  return { employees, employeesSelectItems, fetchEmployees };
}
