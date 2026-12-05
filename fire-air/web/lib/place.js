// Saved places (localStorage only) and one-shot geolocation.
export const LOCATION_ERRORS = {
  denied: 'ไม่ได้รับอนุญาตให้ใช้ตำแหน่ง',
  unsupported: 'เครื่องนี้หาตำแหน่งไม่ได้',
  unavailable: 'หาตำแหน่งไม่สำเร็จ ลองอีกครั้ง',
  timeout: 'หาตำแหน่งนานเกินไป ลองอีกครั้ง',
};

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

export function getPosition(geo = globalThis.navigator?.geolocation, timeoutMs = 15000) {
  return new Promise((resolve) => {
    if (!geo || typeof geo.getCurrentPosition !== 'function') {
      resolve({ ok: false, reason: 'unsupported' });
      return;
    }
    let guard;
    const settle = (result) => {
      clearTimeout(guard);
      resolve(result); // later calls are ignored by the promise: first outcome wins
    };
    // A permission prompt the user ignores never calls back, so guard it.
    guard = setTimeout(() => settle({ ok: false, reason: 'timeout' }), 2 * timeoutMs);
    try {
      geo.getCurrentPosition(
        (pos) => {
          const lat = pos?.coords?.latitude;
          const lon = pos?.coords?.longitude;
          if (isNum(lat) && isNum(lon)) settle({ ok: true, lat, lon });
          else settle({ ok: false, reason: 'unavailable' });
        },
        (err) => {
          const reason = err?.code === 1 ? 'denied' : err?.code === 3 ? 'timeout' : 'unavailable';
          settle({ ok: false, reason });
        },
        { enableHighAccuracy: false, timeout: timeoutMs, maximumAge: 600000 },
      );
    } catch {
      settle({ ok: false, reason: 'unavailable' });
    }
  });
}

// Some browsers throw just for touching localStorage; give null instead.
export function deviceStorage(get = () => globalThis.localStorage) {
  try {
    return get();
  } catch {
    return null;
  }
}

export function loadPlace(storage, key) {
  try {
    const raw = storage.getItem(key);
    if (raw === null || raw === undefined) return null;
    const p = JSON.parse(raw);
    if (!p || !isNum(p.lat) || !isNum(p.lon)) return null;
    if (Math.abs(p.lat) > 90 || Math.abs(p.lon) > 180) return null;
    const name = typeof p.name === 'string' ? p.name.slice(0, 80) : '';
    return { name, lat: p.lat, lon: p.lon };
  } catch {
    return null;
  }
}

export function savePlace(storage, key, place) {
  try {
    storage.setItem(key, JSON.stringify(place));
    return true;
  } catch {
    return false;
  }
}
