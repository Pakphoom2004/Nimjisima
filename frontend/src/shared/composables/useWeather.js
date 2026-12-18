import { ref, onMounted } from 'vue'

// Fallback coordinates: Chiang Mai (default) & Bangkok
const FALLBACK_LOCATIONS = {
  chiangMai: { name: 'เชียงใหม่', lat: 18.7883, lon: 98.9853 },
  bangkok: { name: 'กรุงเทพฯ', lat: 13.7563, lon: 100.5018 },
}

const WMO_WEATHER_MAP = {
  0: { label: 'ท้องฟ้าแจ่มใส', icon: 'Sun' },
  1: { label: 'เมฆบางส่วน', icon: 'Sun' },
  2: { label: 'มีเมฆปานกลาง', icon: 'CloudSun' },
  3: { label: 'มีเมฆมาก', icon: 'Cloud' },
  45: { label: 'มีหมอก', icon: 'CloudFog' },
  48: { label: 'หมอกลงจัด', icon: 'CloudFog' },
  51: { label: 'ฝนปรอยๆ', icon: 'CloudDrizzle' },
  53: { label: 'ฝนปรอยปานกลาง', icon: 'CloudDrizzle' },
  55: { label: 'ฝนปรอยหนาแน่น', icon: 'CloudDrizzle' },
  61: { label: 'ฝนตกเล็กน้อย', icon: 'CloudRain' },
  63: { label: 'ฝนตกปานกลาง', icon: 'CloudRain' },
  65: { label: 'ฝนตกหนัก', icon: 'CloudRain' },
  80: { label: 'ฝนฟ้าคะนองเบา', icon: 'CloudRain' },
  81: { label: 'ฝนตกเป็นแห่งๆ', icon: 'CloudRain' },
  82: { label: 'ฝนตกหนักมาก', icon: 'CloudRain' },
  95: { label: 'พายุฝนฟ้าคะนอง', icon: 'CloudLightning' },
}

function mapWeatherCode(code) {
  return WMO_WEATHER_MAP[code] || { label: 'อากาศปกติ', icon: 'CloudSun' }
}

/**
 * Fetches live current weather from the free Open-Meteo API (no API key needed).
 * Uses browser geolocation when granted, falling back to Chiang Mai / Bangkok coordinates.
 */
export function useWeather() {
  const temperature = ref(null)
  const condition = ref('กำลังโหลดอากาศ...')
  const iconName = ref('CloudSun')
  const locationName = ref(FALLBACK_LOCATIONS.chiangMai.name)
  const loading = ref(true)
  const error = ref(null)

  async function fetchWeather(lat, lon, label) {
    loading.value = true
    error.value = null

    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&timezone=auto`
      const response = await fetch(url)
      if (!response.ok) throw new Error('Weather fetch failed')

      const data = await response.json()
      const current = data?.current
      if (!current) throw new Error('Invalid weather response')

      const mapped = mapWeatherCode(current.weather_code)
      temperature.value = Math.round(current.temperature_2m)
      condition.value = mapped.label
      iconName.value = mapped.icon
      locationName.value = label
    } catch (err) {
      error.value = err.message
      temperature.value = null
      condition.value = 'ไม่สามารถโหลดอากาศได้'
      iconName.value = 'Cloud'
      locationName.value = label
    } finally {
      loading.value = false
    }
  }

  function resolveAndFetch() {
    if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          fetchWeather(position.coords.latitude, position.coords.longitude, 'ตำแหน่งปัจจุบัน')
        },
        () => {
          const fallback = FALLBACK_LOCATIONS.chiangMai
          fetchWeather(fallback.lat, fallback.lon, fallback.name)
        },
        { timeout: 4000, maximumAge: 600_000 }
      )
    } else {
      const fallback = FALLBACK_LOCATIONS.bangkok
      fetchWeather(fallback.lat, fallback.lon, fallback.name)
    }
  }

  onMounted(resolveAndFetch)

  return {
    temperature,
    condition,
    iconName,
    locationName,
    loading,
    error,
    refresh: resolveAndFetch,
  }
}
