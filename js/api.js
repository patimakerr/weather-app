const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const TIMEOUT_MS = 10000;
 
async function request(url, externalSignal) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
 
  if (externalSignal) {
    externalSignal.addEventListener('abort', () => controller.abort());
  }
 
  try {
    const response = await fetch(url, { signal: controller.signal });
 
    if (!response.ok) {
      throw new Error(`Сервер вернул ошибку ${response.status}`);
    }
 
    return await response.json();
  } catch (error) {
    if (error.name === 'AbortError') {
      throw error;
    }
    if (error instanceof TypeError) {
      throw new Error('Не удалось связаться с сервером. Пожалуйста, проверьте подключение к интернету.');
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
 
export function getForecast(lat, lon) {
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
    timezone: 'auto',
    forecast_days: '3',
    wind_speed_unit: 'ms',
  });
 
  return request(`${FORECAST_URL}?${params}`);
}
 
export async function searchCities(query, signal) {
  const params = new URLSearchParams({
    name: query,
    count: '7',
    language: 'ru',
    format: 'json',
  });
 
  const data = await request(`${GEOCODING_URL}?${params}`, signal);
 
  return (data.results ?? []).map((city) => ({
    id: String(city.id),
    name: city.name,
    region: [city.admin1, city.country].filter(Boolean).join(', '),
    lat: city.latitude,
    lon: city.longitude,
  }));
}