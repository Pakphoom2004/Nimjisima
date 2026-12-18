<script setup>
import { TrendingUp, ArrowLeft } from 'lucide-vue-next'
import { useRouter } from 'vue-router'
import EmptyState from '@/shared/components/EmptyState.vue'
import BaseButton from '@/shared/components/BaseButton.vue'

const router = useRouter()
</script>

<template>
  <section class="py-12">
    <EmptyState
      title="Stocks Portfolio & AI Analysis"
      description="โมดูลติดตามพอร์ตหุ้น Watchlist และวิเคราะห์งบการเงินผ่าน Python FastAPI Backend กำลังเตรียมพร้อมสำหรับ Phase 4"
      badge="Phase 4 · Coming Soon"
    >
      <template #icon>
        <TrendingUp class="h-6 w-6" />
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
