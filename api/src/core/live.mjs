/**
 * Live conditions for the campus, from Open-Meteo (no key, public data).
 *
 * The board is about staying warm, so the weather is not decoration: the
 * current "feels like" temperature sets an exposure score, and that score is
 * part of how offers are ranked. Everything here degrades: if the upstream
 * call fails we serve the last good snapshot and mark it stale.
 */

export const CAMPUS = {
  label: process.env.CAMPUS_LABEL || 'Aligarh, Uttar Pradesh',
  lat: Number(process.env.CAMPUS_LAT || 27.8974),
  lon: Number(process.env.CAMPUS_LON || 78.088),
  timezone: process.env.CAMPUS_TZ || 'Asia/Kolkata'
};

const SOURCE = 'Open-Meteo';
const SOURCE_URL = 'https://open-meteo.com/';
const CACHE_MS = 10 * 60 * 1000;
const FETCH_TIMEOUT_MS = 4500;

// WMO weather interpretation codes, collapsed to what a board needs to say.
const WMO = [
  [[0], 'Clear sky'],
  [[1], 'Mostly clear'],
  [[2], 'Partly cloudy'],
  [[3], 'Overcast'],
  [[45, 48], 'Fog'],
  [[51, 53, 55, 56, 57], 'Drizzle'],
  [[61, 63, 65, 66, 67], 'Rain'],
  [[71, 73, 75, 77], 'Snow'],
  [[80, 81, 82], 'Rain showers'],
  [[85, 86], 'Snow showers'],
  [[95, 96, 99], 'Thunderstorm']
];

export function describeCode(code) {
  for (const [codes, text] of WMO) if (codes.includes(Number(code))) return text;
  return 'Unknown';
}

/**
 * Turn a feels-like temperature into a 0-100 exposure score.
 * Deliberately simple and monotonic so it can be reasoned about and tested.
 */
export function severityFrom(apparentC, windKmh = 0) {
  if (apparentC === null || apparentC === undefined || apparentC === '') {
    return { score: 40, label: 'Unknown', advice: 'Live conditions unavailable.' };
  }
  const t = Number(apparentC);
  if (!Number.isFinite(t)) return { score: 40, label: 'Unknown', advice: 'Live conditions unavailable.' };
  let score;
  if (t >= 18) score = 12;
  else if (t >= 14) score = 28;
  else if (t >= 10) score = 45;
  else if (t >= 6) score = 65;
  else if (t >= 2) score = 82;
  else score = 94;

  // Wind makes the same temperature bite harder.
  if (windKmh >= 25) score += 4;
  else if (windKmh >= 12) score += 2;
  score = Math.max(0, Math.min(100, score));

  const label =
    score >= 85 ? 'Freezing' : score >= 70 ? 'Very cold' : score >= 50 ? 'Cold' : score >= 30 ? 'Cool' : 'Mild';

  const advice =
    score >= 85
      ? 'Below freezing after dark. Bedding and heating go first.'
      : score >= 70
        ? 'A cold night ahead. Warm layers matter more than distance.'
        : score >= 50
          ? 'Cold enough to matter overnight.'
          : score >= 30
            ? 'Cool evenings. A jacket is usually enough.'
            : 'Quiet night. A jacket is enough.';

  return { score, label, advice };
}

function buildUrl() {
  const params = new URLSearchParams({
    latitude: String(CAMPUS.lat),
    longitude: String(CAMPUS.lon),
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code',
    hourly: 'temperature_2m,apparent_temperature',
    daily: 'temperature_2m_min,temperature_2m_max,sunrise,sunset',
    timezone: CAMPUS.timezone,
    forecast_days: '2'
  });
  return `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
}

/** Pick the coldest hour in the next twenty hours: the number that matters tonight. */
export function coldestOvernight(hourly, nowIso) {
  if (!hourly?.time?.length) return null;
  const start = new Date(nowIso).getTime();
  const end = start + 20 * 3_600_000;
  let best = null;
  for (let i = 0; i < hourly.time.length; i += 1) {
    const at = new Date(`${hourly.time[i]}:00+05:30`).getTime();
    if (!Number.isFinite(at) || at < start || at > end) continue;
    const temp = Number(hourly.temperature_2m?.[i]);
    const feels = Number(hourly.apparent_temperature?.[i]);
    if (!Number.isFinite(temp)) continue;
    if (!best || temp < best.tempC) best = { at: hourly.time[i], tempC: temp, apparentC: feels };
  }
  return best;
}

export function shapePayload(raw, { fetchedAt = new Date().toISOString(), stale = false } = {}) {
  const current = raw?.current || {};
  const daily = raw?.daily || {};
  const hourly = raw?.hourly || {};
  const nowIso = current.time ? `${current.time}:00+05:30` : fetchedAt;
  const tonight = coldestOvernight(hourly, nowIso);
  const severity = severityFrom(current.apparent_temperature, current.wind_speed_10m);

  return {
    ok: true,
    stale,
    source: SOURCE,
    sourceUrl: SOURCE_URL,
    campus: { label: CAMPUS.label, lat: CAMPUS.lat, lon: CAMPUS.lon },
    timezone: raw?.timezone || CAMPUS.timezone,
    now: {
      at: current.time || null,
      tempC: current.temperature_2m ?? null,
      apparentC: current.apparent_temperature ?? null,
      humidity: current.relative_humidity_2m ?? null,
      windKmh: current.wind_speed_10m ?? null,
      code: current.weather_code ?? null,
      text: describeCode(current.weather_code)
    },
    today: {
      minC: daily.temperature_2m_min?.[0] ?? null,
      maxC: daily.temperature_2m_max?.[0] ?? null,
      sunrise: daily.sunrise?.[0] ?? null,
      sunset: daily.sunset?.[0] ?? null
    },
    tonight,
    severity,
    fetchedAt,
    updatedAt: fetchedAt
  };
}

let cache = null; // { at: ms, value }

export function resetCache() {
  cache = null;
}

/**
 * Current conditions. Cached for ten minutes per warm container; on failure
 * returns the last good snapshot marked stale, or a neutral placeholder.
 */
export async function getLive({ now = Date.now(), force = false, fetchImpl = globalThis.fetch } = {}) {
  if (!force && cache && now - cache.at < CACHE_MS) return cache.value;

  try {
    const res = await fetchImpl(buildUrl(), {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS)
    });
    if (!res.ok) throw new Error(`upstream ${res.status}`);
    const raw = await res.json();
    const value = shapePayload(raw, { fetchedAt: new Date(now).toISOString(), stale: false });
    cache = { at: now, value };
    return value;
  } catch (error) {
    if (cache) return { ...cache.value, stale: true, error: String(error.message || error) };
    return {
      ok: false,
      stale: true,
      source: SOURCE,
      sourceUrl: SOURCE_URL,
      campus: { label: CAMPUS.label, lat: CAMPUS.lat, lon: CAMPUS.lon },
      timezone: CAMPUS.timezone,
      now: null,
      today: null,
      tonight: null,
      severity: severityFrom(null),
      fetchedAt: new Date(now).toISOString(),
      updatedAt: new Date(now).toISOString(),
      error: String(error.message || error)
    };
  }
}
