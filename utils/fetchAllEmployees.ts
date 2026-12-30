import type EmployeeApi from '~/api/employee/EmployeeApi';
import type { GetAllEmployeesResponse } from '~/types/models/employee';

export async function fetchAllEmployees(api: EmployeeApi) {
  const employees: GetAllEmployeesResponse['employees'] = [];
  let count: number;
  do {
    const page = await api.getAll({ limit: 200, offset: employees.length, orderBy: 'id' });
    if (!page.employees.length) break;
    employees.push(...page.employees);
    count = page.count;
  } while (employees.length < count);
  return employees;
}
