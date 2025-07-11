<script setup lang="ts">
import type { TableColumn } from "@nuxt/ui/dist/module";

definePageMeta({
  layout: "admin",
});

const api = useApi();
const toast = useToast();
const router = useRouter();

const page = ref<number>(1);
const total = ref<number>(0);
const limit = ref<number>(100);
const orderBy = ref<string | undefined>();
const orderBySorting = ref<string | undefined>();

type Leave = {};

const leaves = ref<Leave[]>([]);
</script>

<template></template>
