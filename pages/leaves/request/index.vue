<script setup lang="ts">
import { CalendarDate } from '@internationalized/date';
import { pl } from '@nuxt/ui/locale';

definePageMeta({
  layout: 'default',
});

const state = reactive<
  Partial<{ employeeId: string; startingDate: string; endingDate: string }>
>({
  employeeId: '',
  startingDate: '',
  endingDate: '',
});

const modelValue = shallowRef({
  start: new CalendarDate(2025, 7, 18),
  end: new CalendarDate(2025, 7, 20),
});
</script>

<template>
  <div class="space-y-16">
    <!-- Hero section -->
    <div
      class="relative isolate min-h-[80vh] flex items-center justify-center overflow-hidden"
    >
      <!-- Spotlight effect -->
      <div
        class="pointer-events-none absolute z-0 w-[700px] h-[700px] bg-radial-spotlight"
        style="top: 50%; left: 50%; transform: translate(-50%, -50%)"
      />

      <!-- Content -->
      <div class="relative z-10 text-center animate-fade-in max-w-2xl">
        <UBadge variant="subtle" class="mb-4"
          >Leaves system - powered by Jakub Uryga</UBadge
        >
        <h1 class="text-4xl md:text-5xl font-bold mb-4">
          Kalendarz zgłoszeniowy<br />
          <span class="text-primary">urlopów pracowniczych</span>
        </h1>
        <p class="text-gray-500 dark:text-gray-400 mb-6">
          Tutaj możesz zgłosić swój urlop – wypełnij wniosek, a my zajmiemy się
          resztą!
        </p>
        <div class="flex justify-center gap-4">
          <UButton variant="ghost" size="lg" to="https://github.com/Reperaturki"
            >Dowiedz się więcej</UButton
          >
        </div>
      </div>
    </div>

    <section
      class="max-w-4xl mx-auto flex flex-col items-center justify-center overflow-hidden bg-zinc-50 dark:bg-zinc-800 p-10 rounded-xl shadow animate-fade-in-up"
    >
      <h2 class="text-center text-2xl font-semibold mb-16">Formularz urlopów</h2>
      <UForm :state="state" class="space-y-8">
        <UFormField label="Email" name="email">
          <UApp>
            <UCalendar
              v-model="modelValue"
              class="p-2"
              :number-of-months="2"
              range
            />
          </UApp>
        </UFormField>
        <UFormField label="Pracownik" name="departmentId">
          <USelect v-model="state.employeeId" value-key="id" class="w-full" />
        </UFormField>

        <div class="pt-2">
          <UButton type="submit" block> Wyślij zgłoszenie </UButton>
        </div>
      </UForm>
    </section>
  </div>
</template>

<style scoped>
@keyframes fade-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes slide-up {
  from {
    transform: translateY(10px);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}

.animate-fade-in {
  animation: fade-in 0.8s ease-out;
}

.animate-slide-up {
  animation: slide-up 0.6s ease-out;
}

.animate-fade-in-up {
  animation: fade-in 0.6s ease-out, slide-up 0.6s ease-out;
}

.bg-radial-spotlight {
  /* domyślnie (jasny motyw) */
  background: radial-gradient(
    circle at center,
    rgba(34, 197, 94, 0.12) 0%,
    rgba(34, 197, 94, 0.06) 35%,
    transparent 65%
  );
  mask-image: radial-gradient(circle at center, black 60%, transparent 100%);
  -webkit-mask-image: radial-gradient(circle at center, black 60%, transparent 100%);
}

.dark .bg-radial-spotlight {
  background: radial-gradient(
    circle at center,
    rgba(34, 197, 94, 0.08) 0%,
    rgba(34, 197, 94, 0.04) 35%,
    transparent 65%
  );
}
</style>
