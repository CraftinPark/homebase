// The weather outside the window, from Open-Meteo (https://open-meteo.com), which is free and needs no account.
export interface Weather {
  label: string;
  celsius: number | null;
  clouds: number; // part of the sky, from 0 to 1
  falling: 'rain' | 'snow' | null;
  amount: number; // of rain or snow, from 0 to 1
  fog: boolean;
  thunder: boolean;
  wind: number; // km/h
}
export interface Place { latitude: number; longitude: number }

// What the window shows when the weather isn't known.
export const FAIR: Weather = {
  label: 'Fair', celsius: null, clouds: 0.35, falling: null, amount: 0, fog: false, thunder: false, wind: 8,
};

// Only the rough place, to about 10 km, is needed for the weather, so nothing more exact leaves the device.
export const roughPlace = ({ latitude, longitude }: Place): Place =>
  ({ latitude: Math.round(latitude * 10) / 10, longitude: Math.round(longitude * 10) / 10 });

export const weatherUrl = (place: Place) => {
  const { latitude, longitude } = roughPlace(place);
  return `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}`
    + '&current=weather_code,cloud_cover,temperature_2m,wind_speed_10m';
};

type Kind = Pick<Weather, 'label'> & Partial<Weather>;
const rain = (label: string, amount: number): Kind => ({ label, falling: 'rain', amount });
const snow = (label: string, amount: number): Kind => ({ label, falling: 'snow', amount });
// By WMO weather code.
const KINDS: Record<number, Kind> = {
  0: { label: 'Clear' }, 1: { label: 'Mostly clear' }, 2: { label: 'Partly cloudy' }, 3: { label: 'Overcast' },
  45: { label: 'Fog', fog: true }, 48: { label: 'Freezing fog', fog: true },
  51: rain('Light drizzle', 0.15), 53: rain('Drizzle', 0.25), 55: rain('Heavy drizzle', 0.35),
  56: rain('Freezing drizzle', 0.2), 57: rain('Freezing drizzle', 0.35),
  61: rain('Light rain', 0.3), 63: rain('Rain', 0.6), 65: rain('Heavy rain', 1),
  66: rain('Freezing rain', 0.4), 67: rain('Freezing rain', 0.8),
  71: snow('Light snow', 0.3), 73: snow('Snow', 0.6), 75: snow('Heavy snow', 1), 77: snow('Snow grains', 0.3),
  80: rain('Light showers', 0.3), 81: rain('Showers', 0.6), 82: rain('Heavy showers', 1),
  85: snow('Snow showers', 0.5), 86: snow('Heavy snow showers', 1),
  95: { ...rain('Thunderstorm', 0.7), thunder: true },
  96: { ...rain('Thunderstorm with hail', 0.8), thunder: true }, 99: { ...rain('Thunderstorm with hail', 1), thunder: true },
};

// Reads the answer from weatherUrl. Throws if it is not one.
export function parseWeather(answer: unknown): Weather {
  const now = (answer as { current?: Record<string, unknown> } | null)?.current;
  const number = (key: string) => {
    const value = now?.[key];
    if (typeof value !== 'number') throw new Error(`No ${key} in the weather`);
    return value;
  };
  const kind = KINDS[number('weather_code')];
  if (!kind) throw new Error('Unknown weather code');
  const clouds = Math.min(1, Math.max(0, number('cloud_cover') / 100));
  return {
    ...FAIR, ...kind,
    clouds: kind.falling || kind.label === 'Overcast' ? Math.max(0.85, clouds) : clouds,
    celsius: number('temperature_2m'), wind: number('wind_speed_10m'),
  };
}

// How much the clouds hide the sun, moon and stars, from 0 to 1.
export const coverOf = ({ clouds }: Weather) => Math.min(1, Math.max(0, (clouds - 0.4) / 0.45));
