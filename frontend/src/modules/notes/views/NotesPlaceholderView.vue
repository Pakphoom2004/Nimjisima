<script setup>
import { BookOpen, ArrowLeft } from 'lucide-vue-next'
import { useRouter } from 'vue-router'
import EmptyState from '@/shared/components/EmptyState.vue'
import BaseButton from '@/shared/components/BaseButton.vue'

const router = useRouter()
</script>

<template>
  <section class="py-12">
    <EmptyState
      title="Notes & Second Brain"
      description="พื้นที่จดบันทึก Markdown จัดหมวดหมู่ความรู้ และค้นหาด้วย Semantic Search เตรียมพร้อมสำหรับฐานข้อมูล note_* ใน Supabase"
      badge="Phase 3 · Coming Soon"
    >
      <template #icon>
        <BookOpen class="h-6 w-6" />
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
