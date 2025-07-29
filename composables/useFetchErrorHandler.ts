import { FetchError } from 'ofetch';

export const useFetchError = () => {
  const toast = useToast();

  const handleFetchError = (e: any, entityName: string) => {
    if (e instanceof FetchError) {
      if (e.statusCode === 422) {
        toast.add({
          title: `${entityName.toLocaleUpperCase(
            'pl-PL'
          )}: Błąd podczas komunikacji z serwerem.`,
          description: 'Dane które podałeś zawierają błąd!',
          color: 'error',
          duration: 3000,
        });

        return;
      } else {
        toast.add({
          title: `${entityName.toLocaleUpperCase(
            'pl-PL'
          )}: Błąd podczas komunikacji z serwerem.`,
          description: e.message,
          color: 'error',
        });
        return;
      }
    }

    toast.add({
      title: `${entityName}: ${e?.statusMessage || 'Błąd połączenia z serwerem'}`,
      description: e?.data?.message || 'Coś poszło nie tak',
      color: 'error',
      duration: 3000,
    });
  };

  return { handleFetchError };
};
