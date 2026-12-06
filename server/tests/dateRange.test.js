const test = require('node:test');
const assert = require('node:assert/strict');
const {
  getDateRange,
  getDayRange,
  getWeekRange,
  getMonthRange,
  getYearRange,
} = require('../utils/dateRange');

test('date-only ranges include the entire end date in UTC', () => {
  const { start, end } = getDateRange('2026-03-02', '2026-03-08');
  assert.equal(start.toISOString(), '2026-03-02T00:00:00.000Z');
  assert.equal(end.toISOString(), '2026-03-08T23:59:59.999Z');
});

test('invalid and reversed dates are rejected with a client error', () => {
  assert.throws(() => getDateRange('2026-02-31', '2026-03-01'), { statusCode: 400 });
  assert.throws(() => getDateRange('2026-02-30T00:00:00Z', null), { statusCode: 400 });
  assert.throws(() => getDateRange('2026-03-09', '2026-03-01'), { statusCode: 400 });
  assert.throws(() => getDateRange(['2026-03-01'], null), { statusCode: 400 });
});

test('daily range covers a single UTC day', () => {
  const { start, end } = getDayRange('2026-12-04');
  assert.equal(start.toISOString(), '2026-12-04T00:00:00.000Z');
  assert.equal(end.toISOString(), '2026-12-04T23:59:59.999Z');
});

test('weekly range uses Monday through Sunday UTC', () => {
  const { start, end } = getWeekRange('2026-12-04');
  assert.equal(start.toISOString(), '2026-11-30T00:00:00.000Z');
  assert.equal(end.toISOString(), '2026-12-06T23:59:59.999Z');
});

test('month and year ranges use UTC boundaries', () => {
  const month = getMonthRange(2, 2026);
  assert.equal(month.start.toISOString(), '2026-02-01T00:00:00.000Z');
  assert.equal(month.end.toISOString(), '2026-02-28T23:59:59.999Z');

  const year = getYearRange(2026);
  assert.equal(year.start.toISOString(), '2026-01-01T00:00:00.000Z');
  assert.equal(year.end.toISOString(), '2026-12-31T23:59:59.999Z');
});
