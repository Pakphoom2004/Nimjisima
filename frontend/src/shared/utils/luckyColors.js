/**
 * Thai Daily Lucky Color reference (สีมงคลประจำวัน) indexed by JS Date.getDay() (0 = Sunday .. 6 = Saturday).
 */
const LUCKY_COLORS_BY_DAY = {
  0: {
    dayName: 'วันอาทิตย์',
    highlights: [
      { name: 'เขียว', hex: '#16A34A' },
      { name: 'แดง', hex: '#DC2626' },
      { name: 'ชมพู', hex: '#EC4899' },
    ],
    work: { label: 'แดง · ส้ม', colors: ['#DC2626', '#F97316'] },
    finance: { label: 'เขียว · ดำ', colors: ['#16A34A', '#171717'] },
    love: { label: 'ชมพู · ขาว', colors: ['#EC4899', '#F5F5F4'] },
    avoid: { label: 'ฟ้า · น้ำเงิน', colors: ['#0EA5E9', '#2563EB'] },
  },
  1: {
    dayName: 'วันจันทร์',
    highlights: [
      { name: 'เหลือง', hex: '#EAB308' },
      { name: 'ส้ม', hex: '#F97316' },
      { name: 'ม่วง', hex: '#7C3AED' },
    ],
    work: { label: 'เขียว · เหลือง', colors: ['#16A34A', '#EAB308'] },
    finance: { label: 'ส้ม · ม่วง', colors: ['#F97316', '#7C3AED'] },
    love: { label: 'ฟ้า · น้ำเงิน', colors: ['#0EA5E9', '#2563EB'] },
    avoid: { label: 'แดง', colors: ['#DC2626'] },
  },
  2: {
    dayName: 'วันอังคาร',
    highlights: [
      { name: 'ชมพู', hex: '#EC4899' },
      { name: 'ม่วง', hex: '#7C3AED' },
      { name: 'ส้ม', hex: '#F97316' },
    ],
    work: { label: 'ม่วง · น้ำเงิน', colors: ['#7C3AED', '#2563EB'] },
    finance: { label: 'ส้ม · เทา', colors: ['#F97316', '#737373'] },
    love: { label: 'แดง · ชมพู', colors: ['#DC2626', '#EC4899'] },
    avoid: { label: 'ขาว · เหลือง', colors: ['#F5F5F4', '#EAB308'] },
  },
  3: {
    dayName: 'วันพุธ',
    highlights: [
      { name: 'เขียว', hex: '#16A34A' },
      { name: 'ฟ้า', hex: '#0EA5E9' },
      { name: 'เหลือง', hex: '#EAB308' },
    ],
    work: { label: 'ส้ม · น้ำตาล', colors: ['#F97316', '#92400E'] },
    finance: { label: 'ฟ้า · น้ำเงิน', colors: ['#0EA5E9', '#2563EB'] },
    love: { label: 'ขาว · เหลือง', colors: ['#F5F5F4', '#EAB308'] },
    avoid: { label: 'ชมพู', colors: ['#EC4899'] },
  },
  4: {
    dayName: 'วันพฤหัสบดี',
    highlights: [
      { name: 'ส้ม', hex: '#F97316' },
      { name: 'แดง', hex: '#DC2626' },
      { name: 'เหลือง', hex: '#EAB308' },
    ],
    work: { label: 'ฟ้า · น้ำเงิน', colors: ['#0EA5E9', '#2563EB'] },
    finance: { label: 'ขาว · เหลือง', colors: ['#F5F5F4', '#EAB308'] },
    love: { label: 'เขียว · แดง', colors: ['#16A34A', '#DC2626'] },
    avoid: { label: 'ม่วง · ดำ', colors: ['#7C3AED', '#171717'] },
  },
  5: {
    dayName: 'วันศุกร์',
    highlights: [
      { name: 'ฟ้า', hex: '#0EA5E9' },
      { name: 'ชมพู', hex: '#EC4899' },
      { name: 'เขียว', hex: '#16A34A' },
    ],
    work: { label: 'เหลือง · ขาว', colors: ['#EAB308', '#F5F5F4'] },
    finance: { label: 'เขียว · ชมพู', colors: ['#16A34A', '#EC4899'] },
    love: { label: 'ส้ม · ฟ้า', colors: ['#F97316', '#0EA5E9'] },
    avoid: { label: 'ดำ · เทาเข้ม', colors: ['#171717', '#525252'] },
  },
  6: {
    dayName: 'วันเสาร์',
    highlights: [
      { name: 'ม่วง', hex: '#7C3AED' },
      { name: 'น้ำเงิน', hex: '#2563EB' },
      { name: 'แดง', hex: '#DC2626' },
    ],
    work: { label: 'เทา · ดำ', colors: ['#737373', '#171717'] },
    finance: { label: 'แดง · น้ำเงิน', colors: ['#DC2626', '#2563EB'] },
    love: { label: 'ชมพู · ม่วง', colors: ['#EC4899', '#7C3AED'] },
    avoid: { label: 'เขียว', colors: ['#16A34A'] },
  },
}

export function getTodayLuckyColors(date = new Date()) {
  return LUCKY_COLORS_BY_DAY[date.getDay()] || LUCKY_COLORS_BY_DAY[0]
}
