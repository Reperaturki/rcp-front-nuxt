import type { GetMeResponse } from '../types/models/user';

export const useSessionStore = defineStore('session', () => {
  const session = ref<null | GetMeResponse>(null);

  const isAuthenticated = computed(() => !!session.value);
  const isActive = computed(() => session.value?.isActive);
  const isAdmin = computed(() => session.value?.role.name === 'admin');
  const isLeavesRequester = computed(
    () => session.value?.role.name === 'leavesRequester'
  );
  const isLeavesManager = computed(
    () => session.value?.role.name === 'leavesManager'
  );

  const fetchSession = async () => {
    const api = useApi();
    const errorHandler = useErrorHandler();
    const { data: sessionResponse, error } = await api.user.me();

    const fetchError = toValue(error);

    if (fetchError) {
      if (fetchError.statusCode === 401) {
        return;
      }

      errorHandler.handleFetchErrorSSR(
        fetchError,
        'Błąd podczas ładowania profilu użytkownika'
      );
      return;
    }

    session.value = sessionResponse.value;
  };

  return {
    session,
    fetchSession,
    isAuthenticated,
    isActive,
    isAdmin,
    isLeavesRequester,
    isLeavesManager,
  };
});
