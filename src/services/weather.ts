import type { WeatherDay } from '../types';

function codeLabel(code: number): string {
  if (code === 0) return 'Clear';
  if (code <= 3) return 'Partly cloudy';
  if (code <= 48) return 'Foggy';
  if (code <= 57) return 'Drizzle';
  if (code <= 67) return 'Rain';
  if (code <= 77) return 'Snow';
  if (code <= 82) return 'Rain showers';
  if (code <= 86) return 'Snow showers';
  return 'Stormy';
}

export async function fetchForecast(
  latitude: number,
  longitude: number,
  days = 7,
): Promise<WeatherDay[]> {
  const end = new Date();
  end.setDate(end.getDate() + days - 1);
  const endStr = end.toISOString().slice(0, 10);

  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.searchParams.set('latitude', String(latitude));
  url.searchParams.set('longitude', String(longitude));
  url.searchParams.set('daily', 'weather_code,temperature_2m_max,temperature_2m_min');
  url.searchParams.set('timezone', 'auto');
  url.searchParams.set('forecast_days', String(days));

  const res = await fetch(url.toString());
  if (!res.ok) throw new Error('Weather unavailable');
  const data = (await res.json()) as {
    daily: {
      time: string[];
      weather_code: number[];
      temperature_2m_max: number[];
      temperature_2m_min: number[];
    };
  };

  return data.daily.time.slice(0, days).map((date, i) => {
    const code = data.daily.weather_code[i] ?? 0;
    return {
      date,
      tempMin: Math.round(data.daily.temperature_2m_min[i] ?? 0),
      tempMax: Math.round(data.daily.temperature_2m_max[i] ?? 0),
      code,
      label: codeLabel(code),
    };
  });
}
