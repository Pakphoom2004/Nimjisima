<script setup>
import { Plane, MapPin, Calendar, ArrowUpRight } from 'lucide-vue-next'
import { useRouter } from 'vue-router'
import BaseCard from '@/shared/components/BaseCard.vue'
import BaseButton from '@/shared/components/BaseButton.vue'

const router = useRouter()
</script>

<template>
  <BaseCard variant="dark" padding="lg" class="flex h-full flex-col justify-between gap-6">
    <!-- Card Header -->
    <div class="flex items-center justify-between gap-3">
      <div class="flex items-center gap-2.5">
        <div class="flex h-9 w-9 items-center justify-center rounded-2xl bg-white/10 text-white">
          <Plane class="h-4 w-4" />
        </div>
        <div>
          <h2 class="text-sm font-semibold tracking-tight text-white sm:text-[15px]">
            Trip Planner
          </h2>
          <p class="text-[11px] text-neutral-400">แผนการเดินทางและทริปถัดไป</p>
        </div>
      </div>

      <span
        class="rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-neutral-200"
      >
        Coming Soon
      </span>
    </div>

    <!-- Center Empty Placeholder (No Mock Data) -->
    <div
      class="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-white/[0.03] px-5 py-8 text-center"
    >
      <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-white">
        <Plane class="h-5 w-5" />
      </div>
      <p class="mt-4 text-sm font-medium text-white">ยังไม่มีทริปที่วางแผนไว้</p>
      <p class="mt-1.5 max-w-[240px] text-xs leading-relaxed text-neutral-400">
        พื้นที่สำหรับแสดงทริปถัดไป นับถอยหลังวันเดินทาง จุดหมาย และงบประมาณท่องเที่ยวในอนาคต
      </p>

      <!-- Preview Slots Indicator -->
      <div class="mt-5 flex flex-wrap items-center justify-center gap-2 text-[11px] text-neutral-400">
        <span class="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1">
          <MapPin class="h-3 w-3" />
          จุดหมาย
        </span>
        <span class="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1">
          <Calendar class="h-3 w-3" />
          กำหนดการ
        </span>
      </div>
    </div>

    <!-- Footer Action -->
    <div class="space-y-3">
      <div class="flex items-center justify-between rounded-2xl bg-white/[0.06] px-4 py-3 text-xs">
        <span class="text-neutral-400">สถานะโมดูล</span>
        <span class="font-medium text-white">เตรียมพร้อมสำหรับ Phase 2</span>
      </div>

      <BaseButton
        variant="inverse"
        size="md"
        class="w-full"
        @click="router.push('/trip')"
      >
        <span>เปิดหน้า Trip</span>
        <ArrowUpRight class="h-4 w-4" />
      </BaseButton>
    </div>
  </BaseCard>
</template>
