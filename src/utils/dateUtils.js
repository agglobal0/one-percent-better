/**
 * Consistent local-date utilities.
 * Never uses UTC `.toISOString().split('T')[0]` so timezone offsets never shift dates.
 */

export function toLocalDateKey(date = new Date()) {
  const d = date instanceof Date ? date : parseLocalDate(date)
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function parseLocalDate(dateStr) {
  if (dateStr instanceof Date) {
    return new Date(dateStr.getFullYear(), dateStr.getMonth(), dateStr.getDate())
  }
  if (!dateStr || typeof dateStr !== 'string') {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), now.getDate())
  }
  const [y, m, d] = dateStr.slice(0, 10).split('-').map(Number)
  return new Date(y, (m || 1) - 1, d || 1)
}

export function getTodayKey() {
  return toLocalDateKey(new Date())
}

export function addDays(dateInput, delta) {
  const d = parseLocalDate(dateInput)
  d.setDate(d.getDate() + delta)
  return toLocalDateKey(d)
}

export function isFutureDate(dateKey, todayKey = getTodayKey()) {
  return dateKey > todayKey
}

export function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
}

export function getDaysInMonth(year, monthIndex) {
  // monthIndex: 0-11
  return new Date(year, monthIndex + 1, 0).getDate()
}

export function getDateRangeKeys(startKey, endKey) {
  const keys = []
  if (!startKey || !endKey || startKey > endKey) return keys
  let current = parseLocalDate(startKey)
  const end = parseLocalDate(endKey)
  while (current <= end) {
    keys.push(toLocalDateKey(current))
    current.setDate(current.getDate() + 1)
  }
  return keys
}

export function getWeekStartKey(dateInput, weekStartDay = 1) {
  const d = parseLocalDate(dateInput)
  const day = d.getDay() // 0 = Sun, 1 = Mon, ..., 6 = Sat
  const diff = (day - weekStartDay + 7) % 7
  d.setDate(d.getDate() - diff)
  return toLocalDateKey(d)
}

export function getWeekEndKey(dateInput, weekStartDay = 1) {
  const start = getWeekStartKey(dateInput, weekStartDay)
  return addDays(start, 6)
}

export function getMonthStartKey(year, monthIndex) {
  return toLocalDateKey(new Date(year, monthIndex, 1))
}

export function getMonthEndKey(year, monthIndex) {
  return toLocalDateKey(new Date(year, monthIndex + 1, 0))
}

export function formatDisplayDate(dateInput, format = 'MMM d, yyyy') {
  if (!dateInput) return ''
  const d = parseLocalDate(dateInput)
  const monthsShort = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const day = d.getDate()
  const dayPad = String(day).padStart(2, '0')
  const monthPad = String(d.getMonth() + 1).padStart(2, '0')
  const monthShort = monthsShort[d.getMonth()]
  const year = d.getFullYear()

  switch (format) {
    case 'dd/MM/yyyy':
      return `${dayPad}/${monthPad}/${year}`
    case 'MM/dd/yyyy':
      return `${monthPad}/${dayPad}/${year}`
    case 'yyyy-MM-dd':
      return `${year}-${monthPad}-${dayPad}`
    case 'MMM d, yyyy':
    default:
      return `${monthShort} ${day}, ${year}`
  }
}

export function formatFullDateHeader(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : parseLocalDate(dateInput)
  return d.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

export function getWeekdayName(dayIndex, short = true) {
  const full = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const abbr = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  return short ? abbr[dayIndex] : full[dayIndex]
}

export function getMonthName(monthIndex, short = false) {
  const full = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ]
  const abbr = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return short ? abbr[monthIndex] : full[monthIndex]
}
