// Browser data loaders. Every loader settles within its timeout and returns
// {ok: false} on any failure; it never throws and never returns a half-valid object.
import { mean24h } from './pm25.js';

const FAIL = () => ({ ok: false });
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

async function getJson(url, fetchFn, timeoutMs) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetchFn(url, { signal: ctrl.signal });
    if (!res || !res.ok) return null;
    const body = await res.json();
    if (body === null || typeof body !== 'object' || body.error === true) return null;
    return body;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function loadFires(fetchFn = globalThis.fetch, timeoutMs = 8000) {
  try {
    const body = await getJson('data/fires.json', fetchFn, timeoutMs);
    if (!body || typeof body.fetchedAt !== 'string' || !Array.isArray(body.fires)) return FAIL();
    const fires = body.fires.filter(
      (f) => f && isNum(f.lat) && isNum(f.lon) && typeof f.t === 'string',
    );
    let latest = null;
    for (const f of fires) if (latest === null || f.t > latest) latest = f.t;
    return { ok: true, fetchedAt: body.fetchedAt, fires, latest };
  } catch {
    return FAIL();
  }
}

export async function loadWind(place, fetchFn = globalThis.fetch, timeoutMs = 8000) {
  try {
    const url =
      'https://api.open-meteo.com/v1/forecast' +
      `?latitude=${place.lat.toFixed(2)}&longitude=${place.lon.toFixed(2)}` +
      '&current=wind_speed_10m,wind_direction_10m&wind_speed_unit=kmh&timezone=Asia%2FBangkok';
    const body = await getJson(url, fetchFn, timeoutMs);
    const c = body?.current;
    if (!c || !isNum(c.wind_speed_10m) || !isNum(c.wind_direction_10m) || typeof c.time !== 'string') {
      return FAIL();
    }
    return { ok: true, speedKmh: c.wind_speed_10m, fromDeg: c.wind_direction_10m, time: c.time };
  } catch {
    return FAIL();
  }
}

export async function loadPm25(place, fetchFn = globalThis.fetch, timeoutMs = 8000) {
  try {
    const url =
      'https://air-quality-api.open-meteo.com/v1/air-quality' +
      `?latitude=${place.lat.toFixed(2)}&longitude=${place.lon.toFixed(2)}` +
      '&current=pm2_5&hourly=pm2_5&past_days=1&forecast_days=1&timezone=Asia%2FBangkok';
    const body = await getJson(url, fetchFn, timeoutMs);
    const time = body?.current?.time;
    if (typeof time !== 'string' || !Array.isArray(body?.hourly?.time) || !Array.isArray(body?.hourly?.pm2_5)) {
      return FAIL();
    }
    const mean = mean24h(body.hourly.time, body.hourly.pm2_5, time);
    if (mean === null) return FAIL();
    return { ok: true, mean24h: mean, time };
  } catch {
    return FAIL();
  }
}
