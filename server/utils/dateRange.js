const parseDateBound = (value, endOfDay = false) => {
  if (!value) return null;
  if (typeof value !== 'string') return null;
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const isoDateTime = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:?\d{2})$/i.test(value);
  if (!dateOnly && !isoDateTime) return null;
  const date = dateOnly
    ? new Date(`${value}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}Z`)
    : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  if (dateOnly && date.toISOString().slice(0, 10) !== value) return null;
  if (isoDateTime) {
    const [year, month, day] = value.slice(0, 10).split('-').map(Number);
    const calendarDate = new Date(Date.UTC(year, month - 1, day));
    if (calendarDate.getUTCFullYear() !== year ||
        calendarDate.getUTCMonth() !== month - 1 ||
        calendarDate.getUTCDate() !== day) return null;
  }
  return date;
};

const getDateRange = (startDate, endDate) => {
  const start = parseDateBound(startDate);
  const end = parseDateBound(endDate, true);
  if ((startDate && !start) || (endDate && !end)) {
    const error = new Error('Dates must be valid ISO date values');
    error.statusCode = 400;
    throw error;
  }
  if (start && end && start > end) {
    const error = new Error('Start date must be before end date');
    error.statusCode = 400;
    throw error;
  }
  return { start, end };
};

const requireIsoDate = (value, message = 'A valid date is required') => {
  if (!value || typeof value !== 'string') {
    const error = new Error(message);
    error.statusCode = 400;
    throw error;
  }
  const start = parseDateBound(value);
  const end = parseDateBound(value, true);
  if (!start || !end) {
    const error = new Error(message);
    error.statusCode = 400;
    throw error;
  }
  return { start, end };
};

const getDayRange = (date) => requireIsoDate(date);

const getWeekRange = (date) => {
  const { start } = requireIsoDate(date);
  const daysFromMonday = (start.getUTCDay() + 6) % 7;
  const weekStart = new Date(start);
  weekStart.setUTCDate(weekStart.getUTCDate() - daysFromMonday);
  const weekEnd = new Date(weekStart);
  weekEnd.setUTCDate(weekEnd.getUTCDate() + 6);
  weekEnd.setUTCHours(23, 59, 59, 999);
  return { start: weekStart, end: weekEnd };
};

const getMonthRange = (month, year) => {
  if (!Number.isInteger(month) || month < 1 || month > 12 ||
      !Number.isInteger(year) || year < 2000 || year > 2100) {
    const error = new Error('A valid month and year are required');
    error.statusCode = 400;
    throw error;
  }
  return {
    start: new Date(Date.UTC(year, month - 1, 1)),
    end: new Date(Date.UTC(year, month, 0, 23, 59, 59, 999)),
  };
};

const getYearRange = (year) => {
  if (!Number.isInteger(year) || year < 2000 || year > 2100) {
    const error = new Error('A valid year is required');
    error.statusCode = 400;
    throw error;
  }
  return {
    start: new Date(Date.UTC(year, 0, 1)),
    end: new Date(Date.UTC(year, 11, 31, 23, 59, 59, 999)),
  };
};

module.exports = {
  getDateRange,
  getDayRange,
  getWeekRange,
  getMonthRange,
  getYearRange,
};
