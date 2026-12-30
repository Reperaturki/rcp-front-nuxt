import type { AttendanceAdjustment, GetMonthlyAttendanceForEmployeeResponse } from '~/types/models/attendance';

export type Attendance = AttendanceAdjustment & {
  id: string;
  date: string;
  card: string;
  reader: GetMonthlyAttendanceForEmployeeResponse['attendances'][number]['reader'];
  action: string;
};

export function useMonthlyAttendance() {
  const api = useApi();
  const toast = useToast();
  const selectedEmployeeId = ref<string>();
  const currentDate = ref(new Date());
  const dataForTable = ref<Attendance[]>([]);
  const total = ref(0);
  const isLoading = ref(false);
  const loadFailed = ref(false);
  let latestRequest = 0;

  const fetchAttendance = async () => {
    const request = ++latestRequest;
    const employeeId = selectedEmployeeId.value;
    dataForTable.value = [];
    total.value = 0;
    loadFailed.value = false;
    isLoading.value = !!employeeId;
    if (!employeeId) return;

    try {
      const data = await api.attendance.getMonthlyAttendanceForEmployee({
        employeeId,
        year: String(currentDate.value.getFullYear()),
        month: String(currentDate.value.getMonth() + 1).padStart(2, '0'),
      });
      if (request !== latestRequest) return;

      dataForTable.value = data.attendances.map((record) => ({
        id: record.id,
        date: new Date(record.timestamp).toISOString(),
        adjustedTimestamp: record.adjustedTimestamp,
        travelMinutes: record.travelMinutes,
        card: record.card.id,
        reader: record.reader,
        action: record.metadata?.action === 'EXIT' ? 'Wyjście' : 'Wejście',
      }));
      total.value = data.count;
    } catch (e) {
      if (request !== latestRequest) return;
      loadFailed.value = true;
      useFetchErrorHandler('Obecności', e);
    } finally {
      if (request === latestRequest) isLoading.value = false;
    }
  };

  const setNewDate = async (month: number) => {
    if (!selectedEmployeeId.value) {
      toast.add({
        title: 'Nie wybrano pracownika',
        color: 'error',
        description: 'Wybierz pracownika, aby móc przeglądać rekordy.',
      });
      return;
    }
    currentDate.value = new Date(currentDate.value.getFullYear(), month, 1);
    await fetchAttendance();
  };

  watch(selectedEmployeeId, fetchAttendance, { flush: 'sync' });

  return { selectedEmployeeId, currentDate, dataForTable, total, isLoading, loadFailed, setNewDate };
}
