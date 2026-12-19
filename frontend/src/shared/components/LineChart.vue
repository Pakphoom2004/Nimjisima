<script setup>
import { computed } from 'vue'
import { useThemeStore } from '@/core/stores/theme.store'

const props = defineProps({
  series: {
    type: Array,
    required: true,
  },
  categories: {
    type: Array,
    default: () => [],
  },
  height: {
    type: [Number, String],
    default: 280,
  },
  sparkline: {
    type: Boolean,
    default: false,
  },
  colors: {
    type: Array,
    default: null,
  },
  yAxisFormatter: {
    type: Function,
    default: null,
  },
  tooltipFormatter: {
    type: Function,
    default: null,
  },
})

const themeStore = useThemeStore()

  const nonNullPoints = computed(() => {
    const firstSeries = props.series?.[0]?.data || []
    return firstSeries.filter((v) => v !== null && v !== undefined).length
  })

  const chartOptions = computed(() => {
  const dark = themeStore.isDark
  const defaultPalette = props.sparkline
    ? ['#FFFFFF']
    : dark
      ? ['#FFFFFF', '#A3A3A3', '#666666']
      : ['#0F0F0F', '#737373', '#B8B8B3']

  if (props.sparkline) {
    return {
      chart: {
        type: 'area',
        sparkline: { enabled: true },
        toolbar: { show: false },
        animations: { enabled: true, speed: 450 },
      },
      colors: props.colors || defaultPalette,
      stroke: {
        curve: 'smooth',
        width: 2.2,
      },
      fill: {
        type: 'gradient',
        gradient: {
          shadeIntensity: 1,
          opacityFrom: 0.25,
          opacityTo: 0.0,
          stops: [0, 100],
        },
      },
      tooltip: {
        enabled: true,
        theme: 'dark',
        fixed: { enabled: false },
        x: { show: false },
        y: {
          title: { formatter: () => '' },
          formatter:
            props.tooltipFormatter || ((val) => `฿${Math.round(val).toLocaleString('th-TH')}`),
        },
        marker: { show: false },
      },
    }
  }

  return {
    chart: {
      type: 'line',
      toolbar: { show: false },
      zoom: { enabled: false },
      fontFamily: 'Plus Jakarta Sans, Noto Sans Thai, sans-serif',
      background: 'transparent',
      animations: { enabled: true, speed: 450 },
    },
    colors: props.colors || defaultPalette,
    stroke: {
      curve: 'smooth',
      width: [2.8, 2.2, 2],
      dashArray: [0, 0, 5],
    },
    markers: {
      size: nonNullPoints.value <= 1 ? 6 : 4,
      strokeWidth: 2,
      hover: { size: 7 },
    },
    grid: {
      borderColor: dark ? 'rgba(255,255,255,0.08)' : 'rgba(15,15,15,0.07)',
      strokeDashArray: 4,
      padding: { left: 8, right: 8, top: 8, bottom: 0 },
    },
    xaxis: {
      categories: props.categories,
      axisBorder: { show: false },
      axisTicks: { show: false },
      labels: {
        style: {
          colors: dark ? '#8A8A86' : '#737373',
          fontSize: '12px',
        },
      },
    },
    yaxis: {
      labels: {
        formatter:
          props.yAxisFormatter ||
          ((val) => {
            if (Math.abs(val) >= 1000) return `฿${(val / 1000).toFixed(0)}k`
            return `฿${Math.round(val)}`
          }),
        style: {
          colors: dark ? '#8A8A86' : '#737373',
          fontSize: '12px',
        },
      },
    },
    legend: {
      position: 'top',
      horizontalAlign: 'right',
      fontSize: '12px',
      fontWeight: 500,
      labels: {
        colors: dark ? '#D4D4D4' : '#404040',
      },
      markers: {
        size: 6,
        strokeWidth: 0,
        offsetX: -4,
      },
      itemMargin: { horizontal: 12 },
    },
    tooltip: {
      theme: dark ? 'dark' : 'light',
      y: {
        formatter:
          props.tooltipFormatter ||
          ((val) => {
            if (val === null || val === undefined) return 'ยังไม่มีข้อมูล'
            return `฿${Math.round(val).toLocaleString('th-TH')}`
          }),
      },
    },
  }
})
</script>

<template>
  <div class="w-full">
    <apexchart
      :type="sparkline ? 'area' : 'line'"
      :height="height"
      :options="chartOptions"
      :series="series"
    />
  </div>
</template>
