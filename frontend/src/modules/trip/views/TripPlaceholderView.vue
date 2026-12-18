<script setup>
import { Plane, ArrowLeft } from 'lucide-vue-next'
import { useRouter } from 'vue-router'
import EmptyState from '@/shared/components/EmptyState.vue'
import BaseButton from '@/shared/components/BaseButton.vue'

const router = useRouter()
</script>

<template>
  <section class="py-12">
    <EmptyState
      title="Trip Planner & Travel Log"
      description="โมดูลวางแผนทริป ตารางการเดินทาง เช็กลิสต์เตรียมตัว และสรุปงบประมาณท่องเที่ยวแต่ละทริป กำลังเตรียมพร้อมสำหรับ Phase 2"
      badge="Phase 2 · Coming Soon"
    >
      <template #icon>
        <Plane class="h-6 w-6" />
      </template>
      <template #action>
        <BaseButton variant="primary" @click="router.push('/')">
          <ArrowLeft class="h-4 w-4" />
          <span>กลับไปที่ Dashboard</span>
        </BaseButton>
      </template>
    </EmptyState>
  </section>
</template>
