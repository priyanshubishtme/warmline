import test from 'node:test';
import assert from 'node:assert/strict';
import { severityFrom, describeCode, shapePayload, coldestOvernight, getLive, resetCache } from '../src/core/live.mjs';

const NOW = '2026-12-19T11:30';

function fixture(overrides = {}) {
  return {
    timezone: 'Asia/Kolkata',
    current: {
      time: NOW,
      temperature_2m: 7.4,
      apparent_temperature: 4.1,
      relative_humidity_2m: 61,
      wind_speed_10m: 13,
      weather_code: 71,
      ...overrides.current
    },
    hourly: {
      time: ['2026-12-19T11:00', '2026-12-19T18:00', '2026-12-19T23:00', '2026-12-20T03:00', '2026-12-20T09:00'],
      temperature_2m: [8, 6, 4, 2.4, 9],
      apparent_temperature: [7, 4, 2, 0.5, 8],
      ...overrides.hourly
    },
    daily: { temperature_2m_min: [2.4], temperature_2m_max: [17], sunrise: ['2026-12-19T07:01'], sunset: ['2026-12-19T17:22'] }
  };
}

test('severity rises as it gets colder, and wind adds to it', () => {
  assert.equal(severityFrom(20).label, 'Mild');
  assert.equal(severityFrom(11).label, 'Cool');
  assert.equal(severityFrom(8).label, 'Cold');
  assert.equal(severityFrom(0).label, 'Freezing');
  assert.ok(severityFrom(4).score > severityFrom(11).score);
  assert.ok(severityFrom(4, 30).score > severityFrom(4, 0).score);
  assert.equal(severityFrom(null).label, 'Unknown');
});

test('WMO codes map to readable conditions', () => {
  assert.equal(describeCode(0), 'Clear sky');
  assert.equal(describeCode(71), 'Snow');
  assert.equal(describeCode(95), 'Thunderstorm');
});

test('the payload keeps the numbers the board shows', () => {
  const payload = shapePayload(fixture(), { fetchedAt: '2026-12-19T11:31:00.000Z' });
  assert.equal(payload.ok, true);
  assert.equal(payload.now.tempC, 7.4);
  assert.equal(payload.now.text, 'Snow');
  assert.equal(payload.tonight.tempC, 2.4);
  assert.equal(payload.severity.label, 'Very cold');
  assert.equal(payload.stale, false);
  assert.equal(payload.source, 'Open-Meteo');
});

test('the coldest overnight hour ignores hours outside the next twenty', () => {
  const coldest = coldestOvernight(fixture().hourly, `${NOW}:00+05:30`);
  assert.equal(coldest.tempC, 2.4);
});

test('a failed upstream call serves the last good reading as stale', async () => {
  resetCache();
  const good = await getLive({
    now: Date.parse('2026-12-19T06:00:00Z'),
    fetchImpl: async () => ({ ok: true, json: async () => fixture() })
  });
  assert.equal(good.stale, false);

  const bad = await getLive({
    now: Date.parse('2026-12-19T06:20:00Z'),
    fetchImpl: async () => {
      throw new Error('network down');
    }
  });
  assert.equal(bad.stale, true);
  assert.equal(bad.now.tempC, 7.4, 'keeps the last good reading');
});

test('with no cache and no network the board still gets a neutral reading', async () => {
  resetCache();
  const offline = await getLive({
    now: Date.parse('2026-12-19T06:00:00Z'),
    fetchImpl: async () => {
      throw new Error('offline');
    }
  });
  assert.equal(offline.ok, false);
  assert.equal(offline.now, null);
  assert.ok(offline.severity.score > 0);
});
