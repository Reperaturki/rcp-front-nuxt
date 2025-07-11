<script setup lang="ts">
import {
  Chart as ChartJS,
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  Title,
  CategoryScale,
  Filler,
  Tooltip,
} from "chart.js";
import { Line } from "vue-chartjs";

const props = defineProps<{
  chartData: any;
}>();

console.log(props.chartData);

const colorMode = useColorMode();

const borderColor = computed(() =>
  colorMode.value === "dark" ? "#22c55e" : "#15803d"
);

const lineChartData = computed(() => ({
  labels: props.chartData.labels,
  datasets: [
    {
      label: "Odczyty",
      data: props.chartData.datasets[0].data,
      borderColor: borderColor.value,
      backgroundColor: borderColor.value,
      pointBackgroundColor: borderColor.value,
      tension: 0.4,
    },
  ],
}));

ChartJS.register(
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  Title,
  CategoryScale,
  Filler,
  Tooltip
);
</script>

<template>
  <Line class="max-h-96" :data="lineChartData" />
</template>
