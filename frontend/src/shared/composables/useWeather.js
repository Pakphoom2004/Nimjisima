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
 * Maps PM2.5 (µg/m³) using Thailand PCD air quality thresholds.
 */
function classifyPm25(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return { label: 'ไม่ทราบค่า', dotClass: 'bg-neutral-400' }
  }
  const n = Number(value)
  if (n <= 15) return { label: 'อากาศดีมาก', dotClass: 'bg-sky-500' }
  if (n <= 25) return { label: 'อากาศดี', dotClass: 'bg-emerald-500' }
  if (n <= 37.5) return { label: 'ปานกลาง', dotClass: 'bg-amber-400' }
  if (n <= 75) return { label: 'เริ่มมีผลต่อสุขภาพ', dotClass: 'bg-orange-500' }
  return { label: 'มีผลต่อสุขภาพ', dotClass: 'bg-red-500' }
}

function cleanThaiPlacePart(text) {
  return String(text || '')
    .trim()
    .replace(/^จังหวัด/, '')
    .replace(/^เทศบาลนคร/, '')
    .replace(/^เทศบาลเมือง/, '')
    .replace(/^เทศบาลตำบล/, '')
    .replace(/^อำเภอ/, '')
    .replace(/^เขต/, '')
    .replace(/^แขวง/, '')
    .replace(/^ตำบล/, '')
    .replace(/^กรุงเทพมหานคร$/, 'กรุงเทพฯ')
    .trim()
}

function formatPlaceLabel(area, province) {
  const cleanArea = cleanThaiPlacePart(area)
  const cleanProvince = cleanThaiPlacePart(province)

  if (cleanArea && cleanProvince) {
    if (cleanArea === cleanProvince || cleanArea.includes(cleanProvince)) {
      return cleanProvince
    }
    return `${cleanArea}, ${cleanProvince}`
  }
  return cleanProvince || cleanArea || null
}

/**
 * Reverse-geocodes coordinates into a concise Thai place name (e.g. "สุเทพ, เชียงใหม่" or "ปทุมวัน, กรุงเทพฯ").
 */
async function resolvePlaceName(lat, lon) {
  // Primary: BigDataCloud client reverse geocoding (free, no key, CORS-friendly)
  try {
    const bdcUrl = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=th`
    const res = await fetch(bdcUrl)
    if (res.ok) {
      const data = await res.json()
      const label = formatPlaceLabel(data.city || data.locality, data.principalSubdivision)
      if (label) return label
    }
  } catch {
    // Fall through to secondary provider
  }

  // Secondary: OpenStreetMap Nominatim
  try {
    const nomUrl = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&accept-language=th`
    const res = await fetch(nomUrl)
    if (res.ok) {
      const data = await res.json()
      const addr = data.address || {}
      const area = addr.suburb || addr.city_district || addr.town || addr.county || addr.city
      const province = addr.state || addr.province || addr.city
      const label = formatPlaceLabel(area, province)
      if (label) return label
    }
  } catch {
    // Ignore and fall back
  }

  return `${lat.toFixed(2)}, ${lon.toFixed(2)}`
}

/**
 * Fetches live current weather + PM2.5 air quality + actual Thai place name
 * from free no-API-key services using browser geolocation with Chiang Mai / Bangkok fallback.
 */
export function useWeather() {
  const temperature = ref(null)
  const condition = ref('กำลังโหลดอากาศ...')
  const iconName = ref('CloudSun')
  const pm25 = ref(null)
  const pm25Level = ref({ label: '', dotClass: 'bg-neutral-400' })
  const locationName = ref('กำลังระบุพื้นที่...')
  const loading = ref(true)
  const error = ref(null)

  async function fetchWeatherAndAirQuality(lat, lon, knownLabel = null) {
    loading.value = true
    error.value = null
    if (knownLabel) {
      locationName.value = knownLabel
    }

    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&timezone=auto`
    const airQualityUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=pm2_5&timezone=auto`

    const [weatherRes, aqRes, placeRes] = await Promise.allSettled([
      fetch(weatherUrl).then((r) => (r.ok ? r.json() : Promise.reject(new Error('Weather fetch failed')))),
      fetch(airQualityUrl).then((r) => (r.ok ? r.json() : Promise.reject(new Error('PM2.5 fetch failed')))),
      knownLabel ? Promise.resolve(knownLabel) : resolvePlaceName(lat, lon),
    ])

    if (weatherRes.status === 'fulfilled' && weatherRes.value?.current) {
      const current = weatherRes.value.current
      const mapped = mapWeatherCode(current.weather_code)
      temperature.value = Math.round(current.temperature_2m)
      condition.value = mapped.label
      iconName.value = mapped.icon
    } else {
      error.value = weatherRes.reason?.message || 'Weather fetch failed'
      temperature.value = null
      condition.value = 'ไม่สามารถโหลดอากาศได้'
      iconName.value = 'Cloud'
    }

    if (
      aqRes.status === 'fulfilled' &&
      aqRes.value?.current?.pm2_5 !== undefined &&
      aqRes.value?.current?.pm2_5 !== null
    ) {
      const rawPm = Number(aqRes.value.current.pm2_5)
      pm25.value = Math.round(rawPm)
      pm25Level.value = classifyPm25(rawPm)
    } else {
      pm25.value = null
      pm25Level.value = classifyPm25(null)
    }

    if (placeRes.status === 'fulfilled' && placeRes.value) {
      locationName.value = placeRes.value
    } else {
      locationName.value = FALLBACK_LOCATIONS.chiangMai.name
    }

    loading.value = false
  }

  function resolveAndFetch() {
    if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          fetchWeatherAndAirQuality(position.coords.latitude, position.coords.longitude, null)
        },
        () => {
          const fallback = FALLBACK_LOCATIONS.chiangMai
          fetchWeatherAndAirQuality(fallback.lat, fallback.lon, fallback.name)
        },
        { timeout: 4000, maximumAge: 600_000 }
      )
    } else {
      const fallback = FALLBACK_LOCATIONS.bangkok
      fetchWeatherAndAirQuality(fallback.lat, fallback.lon, fallback.name)
    }
  }

  onMounted(resolveAndFetch)

  return {
    temperature,
    condition,
    iconName,
    pm25,
    pm25Level,
    locationName,
    loading,
    error,
    refresh: resolveAndFetch,
  }
}
