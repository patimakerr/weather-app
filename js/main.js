import { getForecast } from './api.js';
import { getCurrentPosition } from './geolocation.js';
import { loadState, saveState } from './storage.js';
import { renderTabs, renderLoading, renderError, renderEmpty, renderWeather } from './ui.js';
import { createModal } from './modal.js';
import { initCitySearch } from './city-search.js';
 
const CURRENT_LOCATION_ID = 'current';
const MAX_LOCATIONS = 10;
 
const elements = {
  tabs: document.querySelector('#tabs'),
  weather: document.querySelector('#weather'),
  refreshButton: document.querySelector('#refresh-btn'),
  addButton: document.querySelector('#add-city-btn'),
  modal: document.querySelector('#city-modal'),
  form: document.querySelector('#city-form'),
  input: document.querySelector('#city-input'),
  suggestions: document.querySelector('#suggestions'),
  error: document.querySelector('#city-error'),
  submitButton: document.querySelector('#city-submit'),
};
 
const state = loadState() ?? { locations: [], activeId: null };
 
let lastRequestId = 0;
 
function getActiveLocation() {
  return state.locations.find((location) => location.id === state.activeId)
    ?? state.locations[0]
    ?? null;
}
 
function updateControls() {
  elements.addButton.disabled = state.locations.length >= MAX_LOCATIONS;
  elements.refreshButton.disabled = state.locations.length === 0;
}
 
function updateTabs() {
  renderTabs(elements.tabs, state.locations, state.activeId, {
    onSelect: handleTabClick,
    onRemove: removeLocation,
  });
  updateControls();
}
 
/*Загрузка погоды*/
 
async function loadWeather() {
  const location = getActiveLocation();
 
  if (!location) {
    renderEmpty(elements.weather, () => modal.open());
    return;
  }
 
  const requestId = ++lastRequestId;
  elements.refreshButton.disabled = true;
  elements.refreshButton.textContent = 'Обновляем…';
  renderLoading(elements.weather);
 
  try {
    const data = await getForecast(location.lat, location.lon);
    if (requestId !== lastRequestId) return;
    renderWeather(elements.weather, location, data);
  } catch (error) {
    if (requestId !== lastRequestId) return;
    const message = error.name === 'AbortError'
      ? 'Сервер слишком долго не отвечает. Попробуйте ещё раз.'
      : error.message;
    renderError(elements.weather, message, loadWeather);
  } finally {
    if (requestId === lastRequestId) {
      elements.refreshButton.disabled = false;
      elements.refreshButton.textContent = 'Обновить';
    }
  }
}
 
/*Работа со списком городов*/

function handleTabClick(id) {
  if (id === state.activeId) return;
  selectLocation(id);
}
 
function selectLocation(id) {
  state.activeId = id;
  saveState(state);
  updateTabs();
  loadWeather();
}
 
function addLocation(city) {
  if (state.locations.some((location) => location.id === city.id)) {
    return 'Этот город уже добавлен';
  }
 
  state.locations.push({
    id: city.id,
    name: city.name,
    region: city.region,
    lat: city.lat,
    lon: city.lon,
  });
 
  modal.close();
  selectLocation(city.id);
  return null;
}
 
function removeLocation(id) {
  state.locations = state.locations.filter((location) => location.id !== id);
 
  if (state.activeId === id) {
    state.activeId = state.locations[0]?.id ?? null;
  }
 
  saveState(state);
  updateTabs();
  loadWeather();
 
  if (state.locations.length === 0) {
    modal.open({ text: 'Добавьте город, чтобы увидеть прогноз погоды.', required: true });
  }
}
 
/*Модальное окно и форма*/
 
const citySearch = initCitySearch({
  form: elements.form,
  input: elements.input,
  list: elements.suggestions,
  errorElement: elements.error,
  submitButton: elements.submitButton,
  onSubmit: addLocation,
});
 
const modal = createModal(elements.modal, {
  onOpen: () => {
    citySearch.reset();
    citySearch.focus();
  },
  onClose: () => citySearch.reset(),
});
 
/*Геолокация при первом запуске*/
 
async function detectLocation() {
  renderLoading(elements.weather, 'Определяем ваше местоположение…');
 
  try {
    const { lat, lon } = await getCurrentPosition();
 
    state.locations.unshift({
      id: CURRENT_LOCATION_ID,
      name: 'Текущее местоположение',
      lat,
      lon,
      isCurrent: true,
    });
    selectLocation(CURRENT_LOCATION_ID);
  } catch {
    renderEmpty(elements.weather, () => modal.open());
    modal.open({
      text: 'Доступ к геопозиции не предоставлен. Введите город, чтобы получить прогноз погоды.',
      required: true,
    });
  }
}

 
function init() {
  elements.refreshButton.addEventListener('click', loadWeather);
  elements.addButton.addEventListener('click', () => modal.open());
 
  if (state.locations.length > 0) {
    state.activeId = getActiveLocation().id;
    updateTabs();
    loadWeather();
  } else {
    updateControls();
    detectLocation();
  }
}
 
init();