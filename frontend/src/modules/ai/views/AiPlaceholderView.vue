<script setup>
import { Sparkles, ArrowLeft } from 'lucide-vue-next'
import { useRouter } from 'vue-router'
import EmptyState from '@/shared/components/EmptyState.vue'
import BaseButton from '@/shared/components/BaseButton.vue'

const router = useRouter()
</script>

<template>
  <section class="py-12">
    <EmptyState
      title="Personal AI Assistant"
      description="ผู้ช่วย AI ส่วนตัวที่เชื่อมต่อกับ FastAPI (/api/v1/ai) สำหรับสรุปรายรับ-รายจ่าย วิเคราะห์พอร์ตหุ้น และตอบคำถามจากบันทึกของคุณ กำลังเตรียมพร้อมสำหรับ Phase 5"
      badge="Phase 5 · Coming Soon"
    >
      <template #icon>
        <Sparkles class="h-6 w-6" />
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
