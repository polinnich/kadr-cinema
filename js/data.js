export const sessions = [
  { id: 'day', time: '16:30', label: 'Дневной', occupied: ['1-2','2-4','3-3','3-4','4-6'] },
  { id: 'evening', time: '19:30', label: 'Вечерний', occupied: ['1-1','1-2','2-3','2-4','4-1','4-2','4-5'] }
];
export const categories = {standard: 'Стандарт', comfort: 'Комфорт', premium: 'Премиум'};
export const seats = Array.from({length: 24}, (_, index) => {
  const row = Math.floor(index / 6) + 1;
  const number = index % 6 + 1;
  const zone = row === 1 ? 'standard' : row === 4 ? 'premium' : 'comfort';
  return {id: `${row}-${number}`, row, number, zone, price: {standard: 350, comfort: 450, premium: 550}[zone]};
});
export const getSession = id => sessions.find(session => session.id === id);
export const getSeat = id => seats.find(seat => seat.id === id);
export const sum = ids => ids.reduce((total, id) => total + getSeat(id).price, 0);
export const money = value => `${new Intl.NumberFormat('ru-RU').format(value)} ₽`;
