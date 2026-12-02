// src/services/weatherService.ts
import AsyncStorage from '@react-native-async-storage/async-storage';

const WEATHER_CACHE_KEY = '@traffic_expert_weather_cache_v1';
const LAST_COORDS_KEY = '@traffic_expert_last_coords_v1';
const CACHE_TTL_MS = 20 * 60 * 1000; // 20 minutes
const LOCATION_THRESHOLD_KM = 2;

export const DEFAULT_WEATHER_COORDS = {
  latitude: 33.8938,
  longitude: 35.5018,
};

export interface CurrentWeather {
  temperatureC: number;
  apparentTemperatureC: number;
  isDay: boolean;
  weatherCode: number;
  windSpeedKmh: number;
  precipitationMm: number;
  visibilityMeters: number;
  time: string;
}

export interface HourlyForecastItem {
  time: string;
  temperatureC: number;
  precipitationProbability: number;
  weatherCode: number;
  windSpeedKmh: number;
  visibilityMeters: number;
}

export interface DailyForecastItem {
  date: string;
  weatherCode: number;
  tempMaxC: number;
  tempMinC: number;
  precipitationProbabilityMax: number;
  windSpeedMaxKmh: number;
}

export interface WeatherData {
  latitude: number;
  longitude: number;
  fetchedAt: number;
  current: CurrentWeather;
  hourly: HourlyForecastItem[];
  daily: DailyForecastItem[];
  isStale?: boolean;
}

interface CachedWeather {
  latitude: number;
  longitude: number;
  fetchedAt: number;
  data: WeatherData;
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function saveLastKnownCoords(latitude: number, longitude: number): Promise<void> {
  try {
    await AsyncStorage.setItem(LAST_COORDS_KEY, JSON.stringify({ latitude, longitude }));
  } catch {
    // Non-critical
  }
}

export async function getLastKnownCoords(): Promise<{ latitude: number; longitude: number } | null> {
  try {
    const raw = await AsyncStorage.getItem(LAST_COORDS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed.latitude === 'number' && typeof parsed.longitude === 'number') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

async function readCache(): Promise<CachedWeather | null> {
  try {
    const raw = await AsyncStorage.getItem(WEATHER_CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as CachedWeather;
  } catch {
    return null;
  }
}

async function writeCache(data: WeatherData): Promise<void> {
  try {
    const payload: CachedWeather = {
      latitude: data.latitude,
      longitude: data.longitude,
      fetchedAt: data.fetchedAt,
      data,
    };
    await AsyncStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Non-critical
  }
}

function parseOpenMeteoResponse(json: any, latitude: number, longitude: number): WeatherData {
  const cur = json.current || {};
  const hourlyRaw = json.hourly || {};
  const dailyRaw = json.daily || {};

  const nowMs = Date.now();
  const hourlyTimes: string[] = hourlyRaw.time || [];
  const hourly: HourlyForecastItem[] = [];

  for (let i = 0; i < hourlyTimes.length && hourly.length < 24; i++) {
    const tMs = new Date(hourlyTimes[i]).getTime();
    if (!Number.isNaN(tMs) && tMs >= nowMs - 60 * 60 * 1000) {
      hourly.push({
        time: hourlyTimes[i],
        temperatureC: Number(hourlyRaw.temperature_2m?.[i] ?? 0),
        precipitationProbability: Number(hourlyRaw.precipitation_probability?.[i] ?? 0),
        weatherCode: Number(hourlyRaw.weather_code?.[i] ?? 0),
        windSpeedKmh: Number(hourlyRaw.wind_speed_10m?.[i] ?? 0),
        visibilityMeters: Number(hourlyRaw.visibility?.[i] ?? 10000),
      });
    }
  }

  const dailyTimes: string[] = dailyRaw.time || [];
  const daily: DailyForecastItem[] = dailyTimes.map((date: string, i: number) => ({
    date,
    weatherCode: Number(dailyRaw.weather_code?.[i] ?? 0),
    tempMaxC: Number(dailyRaw.temperature_2m_max?.[i] ?? 0),
    tempMinC: Number(dailyRaw.temperature_2m_min?.[i] ?? 0),
    precipitationProbabilityMax: Number(dailyRaw.precipitation_probability_max?.[i] ?? 0),
    windSpeedMaxKmh: Number(dailyRaw.wind_speed_10m_max?.[i] ?? 0),
  }));

  return {
    latitude,
    longitude,
    fetchedAt: Date.now(),
    current: {
      temperatureC: Number(cur.temperature_2m ?? 0),
      apparentTemperatureC: Number(cur.apparent_temperature ?? cur.temperature_2m ?? 0),
      isDay: cur.is_day === undefined ? true : Boolean(cur.is_day),
      weatherCode: Number(cur.weather_code ?? 0),
      windSpeedKmh: Number(cur.wind_speed_10m ?? 0),
      precipitationMm: Number(cur.precipitation ?? 0),
      visibilityMeters: Number(cur.visibility ?? 10000),
      time: String(cur.time ?? new Date().toISOString()),
    },
    hourly,
    daily,
    isStale: false,
  };
}

/**
 * Fetch weather from Open-Meteo with AsyncStorage caching.
 * Falls back to stale cached data when offline.
 */
export async function getWeatherForLocation(
  latitude: number,
  longitude: number,
  options?: { forceRefresh?: boolean }
): Promise<WeatherData> {
  const cached = await readCache();
  const isCacheValid =
    cached &&
    !options?.forceRefresh &&
    Date.now() - cached.fetchedAt < CACHE_TTL_MS &&
    haversineKm(cached.latitude, cached.longitude, latitude, longitude) < LOCATION_THRESHOLD_KM;

  if (isCacheValid && cached) {
    return cached.data;
  }

  const url =
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${latitude.toFixed(4)}` +
    `&longitude=${longitude.toFixed(4)}` +
    `&current=temperature_2m,apparent_temperature,is_day,weather_code,wind_speed_10m,precipitation,visibility` +
    `&hourly=temperature_2m,precipitation_probability,weather_code,wind_speed_10m,visibility` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max` +
    `&timezone=auto` +
    `&forecast_days=7`;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`Open-Meteo HTTP ${response.status}`);
    }

    const json = await response.json();
    const parsed = parseOpenMeteoResponse(json, latitude, longitude);
    await writeCache(parsed);
    await saveLastKnownCoords(latitude, longitude);
    return parsed;
  } catch (err) {
    if (cached?.data) {
      return { ...cached.data, isStale: true };
    }
    throw err;
  }
}
