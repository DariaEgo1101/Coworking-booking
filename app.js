const STORAGE_KEY = 'workspaceCoworkingDemoV1';
const initiallyOccupied = ['A04', 'B02'];
const places = [
  { id: 'A01', type: 'Стандарт', price: 150, description: 'Удобное рабочее место в тихой зоне', position: 'seat-a01' },
  { id: 'A02', type: 'Стандарт', price: 150, description: 'Удобное рабочее место в тихой зоне', position: 'seat-a02' },
  { id: 'A03', type: 'Стандарт', price: 150, description: 'Удобное рабочее место в тихой зоне', position: 'seat-a03' },
  { id: 'A04', type: 'Стандарт', price: 150, description: 'Удобное рабочее место в тихой зоне', position: 'seat-a04' },
  { id: 'B01', type: 'Комфорт', price: 200, description: 'Просторное место с дополнительным пространством', position: 'seat-b01' },
  { id: 'B02', type: 'Комфорт', price: 200, description: 'Просторное место с дополнительным пространством', position: 'seat-b02' },
  { id: 'C01', type: 'У окна', price: 250, description: 'Рабочее место с естественным освещением', position: 'seat-c01' },
  { id: 'C02', type: 'У окна', price: 250, description: 'Рабочее место с естественным освещением', position: 'seat-c02' }
];

const floorPlan = document.querySelector('#floor-plan');
const placesList = document.querySelector('#places-list');
const typeFilter = document.querySelector('#type-filter');
const priceFilter = document.querySelector('#price-filter');
const hoursInput = document.querySelector('#hours');
const hoursError = document.querySelector('#hours-error');
const totalPrice = document.querySelector('#total-price');
const confirmButton = document.querySelector('#confirm-booking');
const formMessage = document.querySelector('#form-message');
const bookingForm = document.querySelector('#booking-form');
const myBookingsList = document.querySelector('#my-bookings-list');
let selectedPlaceId = null;
let isSubmitting = false;
let bookings = loadBookings();

function loadBookings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new Error('Некорректный формат');
    return parsed.filter(item => item && typeof item.id === 'string' && places.some(place => place.id === item.placeId));
  } catch (error) {
    showStorageWarning('Не удалось прочитать сохранённые бронирования. Можно продолжить работу и создать новые.');
    return [];
  }
}

function saveBookings() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
    return true;
  } catch (error) {
    showStorageWarning('Браузер не разрешил сохранить бронь. Проверь настройки хранения данных.');
    return false;
  }
}

function showStorageWarning(message) {
  const target = document.querySelector('#form-message');
  if (target) { target.textContent = message; target.classList.add('error'); }
}

function isOccupied(placeId) {
  return initiallyOccupied.includes(placeId) || bookings.some(booking => booking.placeId === placeId);
}

function getVisiblePlaces() {
  const type = typeFilter.value;
  const maxPrice = priceFilter.value === 'all' ? Infinity : Number(priceFilter.value);
  return places.filter(place => (type === 'all' || place.type === type) && place.price <= maxPrice);
}

function renderPlaces() {
  const visible = getVisiblePlaces();
  if (selectedPlaceId && !visible.some(place => place.id === selectedPlaceId)) {
    selectedPlaceId = null;
    updateSelectedCard();
    formMessage.textContent = 'Выбранное место скрыто фильтром. Выбери другое место.';
  }
  floorPlan.querySelectorAll('.seat').forEach(button => button.remove());
  placesList.innerHTML = '';
  visible.forEach(place => {
    const occupied = isOccupied(place.id);
    const seat = document.createElement('button');
    seat.type = 'button';
    seat.className = `seat ${place.position}${occupied ? ' occupied' : ''}${selectedPlaceId === place.id ? ' selected' : ''}`;
    seat.disabled = occupied;
    seat.setAttribute('aria-label', `Место ${place.id}, ${occupied ? 'занято' : selectedPlaceId === place.id ? 'выбрано' : 'свободно'}, ${place.price} рублей в час`);
    seat.innerHTML = `<strong>${place.id}</strong><small>${occupied ? 'Занято' : selectedPlaceId === place.id ? 'Выбрано' : 'Свободно'}</small>`;
    seat.addEventListener('click', () => selectPlace(place.id));
    floorPlan.append(seat);

    const item = document.createElement('button');
    item.type = 'button';
    item.className = `place-item${selectedPlaceId === place.id ? ' selected' : ''}`;
    item.disabled = occupied;
    item.setAttribute('aria-label', `Выбрать место ${place.id}`);
    item.innerHTML = `<span class="place-main"><span class="place-code">${place.id}</span><span><span class="place-name">Место ${place.id}</span><span class="place-type">${place.type}</span><span class="status-label">${occupied ? 'Занято' : selectedPlaceId === place.id ? 'Выбрано' : 'Свободно'}</span></span></span><span class="place-price">${place.price} ₽<small>за час</small></span>`;
    item.addEventListener('click', () => selectPlace(place.id));
    placesList.append(item);
  });
  document.querySelector('#places-total').textContent = `${visible.length} ${placeWord(visible.length)}`;
  document.querySelector('#empty-list').hidden = visible.length !== 0;
}

function placeWord(number) {
  const mod10 = number % 10, mod100 = number % 100;
  if (mod10 === 1 && mod100 !== 11) return 'место';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'места';
  return 'мест';
}

function selectPlace(id) {
  if (isOccupied(id)) return;
  selectedPlaceId = id;
  formMessage.textContent = '';
  formMessage.classList.remove('error');
  renderPlaces();
  updateSelectedCard();
  document.querySelector('#booking-card').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function updateSelectedCard() {
  const place = places.find(item => item.id === selectedPlaceId);
  const title = document.querySelector('#card-title');
  const description = document.querySelector('#card-description');
  const tags = document.querySelector('#selected-tags');
  if (!place) {
    title.textContent = 'Сначала выбери место';
    description.textContent = 'Выбери свободный стол на плане или в списке, чтобы увидеть подробности и оформить бронирование.';
    tags.innerHTML = '';
    totalPrice.textContent = '— ₽';
    confirmButton.disabled = true;
    return;
  }
  title.textContent = `Рабочее место ${place.id}`;
  description.textContent = place.description;
  tags.innerHTML = `<span class="tag">${place.type}</span><span class="tag">${place.price} ₽ / час</span><span class="tag">Свободно</span>`;
  updatePrice();
}

function updatePrice() {
  const place = places.find(item => item.id === selectedPlaceId);
  const hours = Number(hoursInput.value);
  const valid = Number.isInteger(hours) && hours >= 1 && hours <= 12;
  hoursError.textContent = valid ? '' : 'Укажи целое число от 1 до 12.';
  totalPrice.textContent = place && valid ? `${(place.price * hours).toLocaleString('ru-RU')} ₽` : '— ₽';
  confirmButton.disabled = !place || !valid || isSubmitting;
  return valid;
}

function renderBookings() {
  document.querySelector('#booking-count').textContent = bookings.length;
  myBookingsList.innerHTML = '';
  if (!bookings.length) {
    myBookingsList.innerHTML = '<div class="no-bookings panel">Пока нет бронирований. Выбери рабочее место и оформи первую бронь.</div>';
    return;
  }
  bookings.forEach(booking => {
    const card = document.createElement('article');
    card.className = 'booking-record';
    const info = document.createElement('div');
    info.className = 'record-info';
    const number = document.createElement('span');
    number.className = 'record-number';
    number.textContent = `№${booking.id.slice(-4)}`;
    const text = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = `Место ${booking.placeId} · ${booking.type}`;
    const details = document.createElement('small');
    details.textContent = `${booking.hours} ч. · ${new Date(booking.createdAt).toLocaleString('ru-RU')}`;
    text.append(title, details);
    info.append(number, text);
    const total = document.createElement('span');
    total.className = 'record-total';
    total.textContent = `${booking.total.toLocaleString('ru-RU')} ₽`;
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'cancel-button';
    cancel.textContent = 'Отменить бронь';
    cancel.setAttribute('aria-label', `Отменить бронирование места ${booking.placeId}`);
    cancel.addEventListener('click', () => cancelBooking(booking.id));
    card.append(info, total, cancel);
    myBookingsList.append(card);
  });
}

function cancelBooking(id) {
  const booking = bookings.find(item => item.id === id);
  if (!booking || !confirm(`Отменить бронирование места ${booking.placeId}?`)) return;
  const previous = bookings;
  bookings = bookings.filter(item => item.id !== id);
  if (!saveBookings()) { bookings = previous; return; }
  if (selectedPlaceId === booking.placeId) updateSelectedCard();
  renderPlaces();
  renderBookings();
  formMessage.classList.remove('error');
  formMessage.textContent = `Бронь места ${booking.placeId} отменена. Место снова свободно.`;
}

bookingForm.addEventListener('submit', event => {
  event.preventDefault();
  if (isSubmitting) return;
  if (!selectedPlaceId) {
    formMessage.textContent = 'Сначала выбери свободное рабочее место.';
    formMessage.classList.add('error');
    return;
  }
  if (!updatePrice()) return;
  if (isOccupied(selectedPlaceId)) {
    formMessage.textContent = 'Это место уже занято. Выбери другое.';
    formMessage.classList.add('error');
    renderPlaces();
    return;
  }
  const place = places.find(item => item.id === selectedPlaceId);
  const hours = Number(hoursInput.value);
  const booking = { id: `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`, placeId: place.id, type: place.type, hours, total: place.price * hours, createdAt: new Date().toISOString() };
  isSubmitting = true;
  confirmButton.disabled = true;
  bookings.push(booking);
  if (!saveBookings()) {
    bookings = bookings.filter(item => item.id !== booking.id);
    isSubmitting = false;
    updatePrice();
    return;
  }
  selectedPlaceId = null;
  isSubmitting = false;
  renderPlaces();
  updateSelectedCard();
  renderBookings();
  hoursInput.value = '2';
  formMessage.classList.remove('error');
  formMessage.textContent = `Готово! Место ${place.id} успешно забронировано.`;
  document.querySelector('#my-bookings').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

typeFilter.addEventListener('change', renderPlaces);
priceFilter.addEventListener('change', renderPlaces);
hoursInput.addEventListener('input', updatePrice);
document.querySelector('#reset-filters').addEventListener('click', () => {
  typeFilter.value = 'all'; priceFilter.value = 'all'; renderPlaces();
});
document.querySelector('#reset-demo').addEventListener('click', () => {
  if (!confirm('Удалить все ваши бронирования и вернуть исходное состояние демо?')) return;
  const previous = bookings;
  bookings = [];
  if (!saveBookings()) { bookings = previous; return; }
  selectedPlaceId = null;
  renderPlaces(); updateSelectedCard(); renderBookings();
  formMessage.classList.remove('error');
  formMessage.textContent = 'Демо возвращено к исходному состоянию.';
});

renderPlaces();
updateSelectedCard();
renderBookings();
