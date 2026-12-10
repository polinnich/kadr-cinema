import { getSession, getSeat, sum } from './data.js';
export const STORAGE_KEY = 'kadr-cinema-bookings-v1';
// Validate the full saved state, including duplicate seats across bookings.
export function loadBookings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return {bookings: [], warning: ''};
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new Error('Invalid data');
    const ids = new Set(), occupied = new Set();
    for (const booking of parsed) {
      const session = getSession(booking?.sessionId);
      if (!session || typeof booking.id !== 'string' || !/^KD-[A-Z0-9-]+$/.test(booking.id) || ids.has(booking.id) || !Array.isArray(booking.seats) || !booking.seats.length) throw new Error('Invalid booking');
      ids.add(booking.id);
      for (const id of booking.seats) {
        const key = `${session.id}:${id}`;
        if (!getSeat(id) || session.occupied.includes(id) || occupied.has(key)) throw new Error('Invalid seat');
        occupied.add(key);
      }
      if (booking.total !== sum(booking.seats)) throw new Error('Invalid total');
    }
    return {bookings: parsed, warning: ''};
  } catch (error) {
    return {bookings: [], warning: 'Не удалось прочитать сохранённые брони. Демо продолжит работу; повреждённые данные можно заменить новой бронью или сбросить.'};
  }
}
export function saveBookings(bookings) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings)); return true; }
  catch (error) { return false; }
}
