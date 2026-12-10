// Локальная версия из data.js, storage.js и app.js.
(() => {
"use strict";
const sessions = [
  { id: 'day', time: '16:30', label: 'Дневной', occupied: ['1-2','2-4','3-3','3-4','4-6'] },
  { id: 'evening', time: '19:30', label: 'Вечерний', occupied: ['1-1','1-2','2-3','2-4','4-1','4-2','4-5'] }
];
const categories = {standard: 'Стандарт', comfort: 'Комфорт', premium: 'Премиум'};
const seats = Array.from({length: 24}, (_, index) => {
  const row = Math.floor(index / 6) + 1;
  const number = index % 6 + 1;
  const zone = row === 1 ? 'standard' : row === 4 ? 'premium' : 'comfort';
  return {id: `${row}-${number}`, row, number, zone, price: {standard: 350, comfort: 450, premium: 550}[zone]};
});
const getSession = id => sessions.find(session => session.id === id);
const getSeat = id => seats.find(seat => seat.id === id);
const sum = ids => ids.reduce((total, id) => total + getSeat(id).price, 0);
const money = value => `${new Intl.NumberFormat('ru-RU').format(value)} ₽`;

const STORAGE_KEY = 'kadr-cinema-bookings-v1';
// Validate the full saved state, including duplicate seats across bookings.
function loadBookings() {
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
function saveBookings(bookings) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings)); return true; }
  catch (error) { return false; }
}


const $ = id => document.getElementById(id);
const restored = loadBookings();
let bookings = restored.bookings;
let sessionId = sessions[0].id;
const selected = new Set();
let toastTimer;
const zone = $('zone'), price = $('price');
const currentSession = () => getSession(sessionId);
function occupied(id) {
  return currentSession().occupied.includes(id) || bookings.some(booking => booking.sessionId === sessionId && booking.seats.includes(id));
}
function matches(seat) {
  return (zone.value === 'all' || seat.zone === zone.value) && (price.value === 'all' || seat.price <= Number(price.value));
}
function state(seat) { return occupied(seat.id) ? 'occupied' : selected.has(seat.id) ? 'selected' : 'free'; }
const stateText = {free: 'Свободно', selected: 'Выбрано', occupied: 'Занято'};
function announce(message) {
  clearTimeout(toastTimer);
  $('announcement').textContent = message;
  $('announcement').hidden = false;
  toastTimer = setTimeout(() => { $('announcement').hidden = true; }, 4500);
}
function warning(message) { $('storage-warning').textContent = message; $('storage-warning').hidden = !message; }
function clearSuccess() { $('booking-success').hidden = true; }
function showSuccess(id, saved) {
  $('success-text').textContent = saved ? `Билет ${id} оформлен и сохранён.` : `Билет ${id} оформлен. Браузер не разрешил сохранение.`;
  $('booking-success').hidden = false;
}
function setError(message = '') { $('form-error').textContent = message; $('form-error').hidden = !message; }
function persist() {
  const success = saveBookings(bookings);
  warning(success ? '' : 'Сохранение в браузере недоступно. Брони действуют до обновления страницы.');
  return success;
}
function focusAfter(selector) { if (selector) document.querySelector(selector)?.focus({preventScroll: true}); }
function renderSessions() {
  $('sessions').innerHTML = sessions.map(session => `<button type="button" class="session" data-session="${session.id}" aria-pressed="${session.id === sessionId}"><strong>${session.time}</strong><small>${session.label}${session.id === sessionId ? ' · ✓' : ''}</small></button>`).join('');
}
function seatButton(seat, type) {
  const status = state(seat), filtered = !matches(seat), value = seat.price;
  const attrs = `type="button" data-seat="${seat.id}" data-view="${type}" aria-label="Ряд ${seat.row}, место ${seat.number}, ${categories[seat.zone]}, ${money(value)}, ${filtered ? 'вне фильтра' : stateText[status]}" aria-pressed="${status === 'selected'}" ${status === 'occupied' || filtered ? 'disabled' : ''}`;
  const symbol = status === 'occupied' ? '×' : status === 'selected' ? '✓' : '';
  if (type === 'map') return `<button ${attrs} class="seat ${status}${filtered ? ' filtered' : ''}" title="Ряд ${seat.row}, место ${seat.number} · ${money(value)} · ${stateText[status]}" ${filtered ? 'aria-hidden="true"' : ''}><span>${seat.number}</span>${symbol ? `<span class="symbol" aria-hidden="true">${symbol}</span>` : ''}</button>`;
  return `<button ${attrs} class="list-seat ${status}"><span><strong>Ряд ${seat.row} · Место ${seat.number}</strong><small>${symbol ? symbol + ' ' : ''}${stateText[status]} · ${categories[seat.zone]}</small></span><span class="list-price">${money(value)}</span></button>`;
}
function renderSeats() {
  $('seat-map').innerHTML = [1,2,3,4].map(row => {
    const items = seats.filter(seat => seat.row === row);
    return `<div class="seat-row"><span class="row-number" aria-hidden="true">${row}</span>${items.slice(0,3).map(seat => seatButton(seat,'map')).join('')}<span aria-hidden="true"></span>${items.slice(3).map(seat => seatButton(seat,'map')).join('')}<span class="row-number" aria-hidden="true">${row}</span></div>`;
  }).join('');
  const filtered = seats.filter(matches);
  $('seat-list').innerHTML = filtered.length ? filtered.map(seat => seatButton(seat, 'list')).join('') : '<p class="muted">Нет подходящих мест.</p>';
  $('seat-map').hidden = filtered.length === 0;
  $('no-results').hidden = filtered.length !== 0;
  $('availability').textContent = `Свободно: ${filtered.filter(seat => !occupied(seat.id)).length} из ${filtered.length}`;
  $('list-count').textContent = `${filtered.length} ИЗ 24`;
}
function selectedIds() { return [...selected].sort((a,b) => seats.findIndex(s=>s.id===a)-seats.findIndex(s=>s.id===b)); }
function renderOrder() {
  const ids = selectedIds();
  $('order-session').textContent = `Тихая орбита · ${currentSession().time} · Зал 01`;
  $('selected-count').textContent = ids.length;
  $('selection').innerHTML = ids.length ? ids.map(id => {
    const seat = getSeat(id);
    return `<div class="selection-item"><div><b>Ряд ${seat.row} · Место ${seat.number}</b><small>${categories[seat.zone]}</small></div><strong>${money(seat.price)}</strong><button class="remove-seat" type="button" data-remove="${id}" aria-label="Убрать ряд ${seat.row}, место ${seat.number}">×</button></div>`;
  }).join('') : '<p class="selection-empty">Вы пока не выбрали места.<br>Нажмите на схему зала или выберите места из списка ниже.</p>';
  $('total').textContent = money(sum(ids));
}
function renderBookings() {
  $('ticket-count').textContent = bookings.length;
  $('bookings-list').innerHTML = bookings.length ? [...bookings].reverse().map(booking => {
    const session = getSession(booking.sessionId);
    return `<article class="ticket"><div><p>УЧЕБНЫЙ БИЛЕТ · ${booking.id}</p><h3>Тихая орбита</h3><p>${session.time} · Зал 01 · 2D</p></div><div class="ticket-meta"><strong>Места (${booking.seats.length})</strong><p>${booking.seats.map(id => {const seat=getSeat(id);return `Ряд ${seat.row}, место ${seat.number}`;}).join(' · ')}</p></div><div class="ticket-action"><strong>${money(booking.total)}</strong><button type="button" class="text-button" data-cancel="${booking.id}">Отменить бронь</button></div></article>`;
  }).join('') : '<div class="empty-bookings"><span class="order-icon" aria-hidden="true">↗</span><div><strong>У вас пока нет билетов</strong>Подтвердите выбранные места, и билет появится здесь.</div></div>';
}
function render() { renderSessions(); renderSeats(); renderOrder(); renderBookings(); }
function toggleSeat(id, view) {
  const seat = getSeat(id);
  if (!seat || occupied(id) || !matches(seat)) { setError('Это место недоступно. Выберите другое.'); return; }
  clearSuccess();
  if (selected.has(id)) selected.delete(id); else selected.add(id);
  setError(); renderSeats(); renderOrder();
  focusAfter(`[data-view="${view}"][data-seat="${id}"]`);
}
function updateFilters() {
  const removed = [...selected].filter(id => !matches(getSeat(id)));
  removed.forEach(id => selected.delete(id));
  if (removed.length) announce(`Места вне фильтра убраны из выбора: ${removed.length}.`);
  setError(); renderSeats(); renderOrder();
}
function ask(title, message, action) {
  const dialog = $('confirm-dialog');
  $('dialog-title').textContent = title;
  $('dialog-message').textContent = message;
  dialog.returnValue = 'no';
  dialog.showModal();
  dialog.addEventListener('close', () => { if (dialog.returnValue === 'yes') action(); }, {once: true});
}
$('sessions').addEventListener('click', event => {
  const button = event.target.closest('[data-session]');
  if (!button || button.dataset.session === sessionId) return;
  const hadSelection = selected.size > 0;
  sessionId = button.dataset.session; clearSuccess(); selected.clear(); setError(); render();
  focusAfter(`[data-session="${sessionId}"]`);
  if (hadSelection) announce('Сеанс изменён. Выберите места заново.');
});
for (const id of ['seat-map','seat-list']) $(id).addEventListener('click', event => {
  const button = event.target.closest('[data-seat]');
  if (button) toggleSeat(button.dataset.seat, button.dataset.view);
});
zone.addEventListener('change', updateFilters); price.addEventListener('change', updateFilters);
$('reset-filters').addEventListener('click', () => { zone.value = 'all'; price.value = 'all'; updateFilters(); });
$('selection').addEventListener('click', event => {
  const button = event.target.closest('[data-remove]');
  if (!button) return;
  selected.delete(button.dataset.remove); setError(); renderSeats(); renderOrder();
  ($('selection').querySelector('[data-remove]') || $('confirm')).focus({preventScroll:true});
});
function showTicket(booking, saved) {
  const dialog = $('ticket-dialog');
  $('ticket-dialog-id').textContent = booking.id;
  $('ticket-dialog-session').textContent = getSession(booking.sessionId).time;
  const rows = new Map();
  for (const id of booking.seats) {
    const seat = getSeat(id);
    if (!rows.has(seat.row)) rows.set(seat.row, []);
    rows.get(seat.row).push(seat.number);
  }
  $('ticket-dialog-seats').textContent = [...rows].map(([row, numbers]) => `Ряд ${row} · ${numbers.length === 1 ? 'место' : 'места'} ${numbers.join(', ')}`).join(' / ');
  $('ticket-dialog-total').textContent = money(booking.total);
  $('ticket-dialog-note').textContent = saved ? 'Билет сохранён в разделе «Мои брони». Реальная оплата не производится.' : 'Билет доступен в разделе «Мои брони» до обновления страницы: браузер не разрешил сохранение. Реальная оплата не производится.';
  if (!dialog.open) dialog.showModal();
}
for (const id of ['ticket-close-icon', 'ticket-close']) $(id).addEventListener('click', () => $('ticket-dialog').close());
$('ticket-go').addEventListener('click', () => {
  $('ticket-dialog').close('tickets');
  const heading = $('tickets-title');
  heading.tabIndex = -1;
  heading.focus({preventScroll: true});
  $('tickets').scrollIntoView({block: 'start'});
});
function confirmBooking(event) {
  if ($('ticket-dialog').open) { event.preventDefault(); return; }
  event.preventDefault();
  const ids = selectedIds();
  if (!ids.length) { if ($('booking-success').hidden) setError('Выберите хотя бы одно свободное место.'); return; }
  if (ids.length > seats.length || ids.some(id => !getSeat(id) || occupied(id) || !matches(getSeat(id)))) { setError('В выборе есть недоступные или неверные места. Выберите места заново.'); return; }
  const id = 'KD-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2,7).toUpperCase();
  const booking = {id, sessionId, seats: ids, total: sum(ids)};
  bookings.push(booking);
  selected.clear(); setError(); const saved = persist(); render();
  showSuccess(id, saved);
  showTicket(booking, saved);
  announce(saved ? `Билет ${id} оформлен. Он доступен в разделе «Мои брони».` : 'Учебный билет оформлен, но сохранение в браузере недоступно.');
}
$('confirm').addEventListener('click', confirmBooking);
$('booking-form').addEventListener('submit', confirmBooking);
$('confirm-dialog').addEventListener('click', event => {
  const button = event.target.closest('button[value]');
  if (button) { event.preventDefault(); $('confirm-dialog').close(button.value); }
});
$('bookings-list').addEventListener('click', event => {
  const button = event.target.closest('[data-cancel]'); if (!button) return;
  const id = button.dataset.cancel;
  ask('Отменить бронь?', 'Выбранные места снова станут свободными на этом сеансе.', () => {
    bookings = bookings.filter(booking => booking.id !== id); clearSuccess();
    persist(); setError(); render(); announce('Бронь отменена. Места снова свободны.'); $('reset-demo').focus({preventScroll:true});
  });
});
$('reset-demo').addEventListener('click', () => ask('Сбросить демо?', 'Все ваши учебные билеты будут удалены. Исходная занятость мест сохранится.', () => {
  bookings = []; clearSuccess(); selected.clear(); sessionId = sessions[0].id; zone.value = 'all'; price.value = 'all'; persist(); setError(); render(); announce('Демо сброшено.');
}));
window.addEventListener('storage', event => {
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  const data = loadBookings(); bookings = data.bookings; warning(data.warning);
  for (const id of selected) if (occupied(id)) selected.delete(id);
  render(); announce('Список бронирований обновлён.');
});
warning(restored.warning); render();

})();
