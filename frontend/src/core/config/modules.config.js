/**
 * Single source of truth for Nimjisima topbar tabs and application routes.
 * Ordered by roadmap phase:
 *   Phase 1: Dashboard, Finance
 *   Phase 2: Trip
 *   Phase 3: Notes
 *   Phase 4: Stocks
 *   Phase 5: AI
 *
 * To add, hide, or enable a module, update this array and add its folder under src/modules/.
 */
export const MODULES_CONFIG = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    route: '/',
    icon: 'LayoutDashboard',
    phase: 1,
    status: 'active',
    enabled: true,
    description: 'ภาพรวมการเงินและพื้นที่ส่วนตัว',
    component: () => import('@/modules/dashboard/views/DashboardView.vue'),
  },
  {
    id: 'finance',
    label: 'Finance',
    route: '/finance',
    icon: 'Wallet',
    phase: 1,
    status: 'active',
    enabled: true,
    description: 'จัดการรายรับ เงินเก็บ และรายการค่าใช้จ่ายรายเดือน',
    component: () => import('@/modules/finance/views/FinanceView.vue'),
  },
  {
    id: 'trip',
    label: 'Trip',
    route: '/trip',
    icon: 'Plane',
    phase: 2,
    status: 'coming_soon',
    enabled: true,
    description: 'วางแผนทริป การเดินทาง และงบประมาณท่องเที่ยว',
    component: () => import('@/modules/trip/views/TripPlaceholderView.vue'),
  },
  {
    id: 'notes',
    label: 'Notes',
    route: '/notes',
    icon: 'BookOpen',
    phase: 3,
    status: 'coming_soon',
    enabled: true,
    description: 'บันทึกความรู้และ Second Brain ส่วนตัว',
    component: () => import('@/modules/notes/views/NotesPlaceholderView.vue'),
  },
  {
    id: 'stocks',
    label: 'Stocks',
    route: '/stocks',
    icon: 'TrendingUp',
    phase: 4,
    status: 'coming_soon',
    enabled: true,
    description: 'พอร์ตหุ้นและการวิเคราะห์ด้วย AI',
    component: () => import('@/modules/stocks/views/StocksPlaceholderView.vue'),
  },
  {
    id: 'ai',
    label: 'AI',
    route: '/ai',
    icon: 'Sparkles',
    phase: 5,
    status: 'coming_soon',
    enabled: true,
    description: 'ผู้ช่วย AI อัจฉริยะเชื่อมต่อ FastAPI Backend',
    component: () => import('@/modules/ai/views/AiPlaceholderView.vue'),
  },
]

export const getEnabledModules = () => MODULES_CONFIG.filter((mod) => mod.enabled)
