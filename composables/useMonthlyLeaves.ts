import type { GetAllLeavesForMonthResponse } from '~/types/models/leave';

export type MonthlyLeave = Omit<GetAllLeavesForMonthResponse['leaves'][number], 'metadata'>;

export function useMonthlyLeaves() {
  const api = useApi();
  const currentDate = ref(new Date());
  const leaves = ref<MonthlyLeave[]>([]);
  const filteredLeaves = ref<MonthlyLeave[]>([]);
  const searchQuery = ref('');
  const isLoading = ref(false);
  const { filterArrayOrdered } = useFilterArray<MonthlyLeave>();
  let latestRequest = 0;

  watch([leaves, searchQuery], () => {
    filterArrayOrdered(
      leaves,
      filteredLeaves,
      ['employee.lastName', 'employee.firstName'],
      searchQuery
    );
  });

  const loadLeaves = async (
    year = currentDate.value.getFullYear(),
    month = currentDate.value.getMonth() + 1
  ) => {
    const request = ++latestRequest;
    isLoading.value = true;
    leaves.value = [];
    try {
      const data = await api.leave.getAllForMonth({ year, month });
      if (request === latestRequest) leaves.value = data.leaves;
    } catch (e) {
      if (request === latestRequest) useFetchErrorHandler('Urlopy', e);
    } finally {
      if (request === latestRequest) isLoading.value = false;
    }
  };

  const setNewDate = async (month: number) => {
    currentDate.value = new Date(currentDate.value.getFullYear(), month, 1);
    searchQuery.value = '';
    await loadLeaves();
  };

  return { currentDate, filteredLeaves, searchQuery, isLoading, loadLeaves, setNewDate };
}
