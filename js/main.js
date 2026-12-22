import { getForecast } from './api.js';
import { getCurrentPosition } from './geolocation.js';
import { renderTabs, renderLoading, renderError, renderEmpty, renderWeather } from './ui.js';
 
const CURRENT_LOCATION_ID = 'current';
 
const elements = {
  tabs: document.querySelector('#tabs'),
  weather: document.querySelector('#weather'),
  refreshButton: document.querySelector('#refresh-btn'),
  addButton: document.querySelector('#add-city-btn'),
  modal: document.querySelector('#city-modal'),
};
 
const state = { locations: [], activeId: null };
 
let lastRequestId = 0;
 
function getActiveLocation() {
  return state.locations.find((location) => location.id === state.activeId)
    ?? state.locations[0]
    ?? null;
}
 
function selectLocation(id) {
  state.activeId = id;
  renderTabs(elements.tabs, state.locations, state.activeId, {
    onSelect: selectLocation,
    onRemove: () => {},
  });
  loadWeather();
}
 
async function loadWeather() {
  const location = getActiveLocation();
 
  if (!location) {
    renderEmpty(elements.weather, () => { elements.modal.hidden = false; });
    return;
  }
 
  const requestId = ++lastRequestId;
  elements.refreshButton.disabled = true;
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
    }
  }
}
 
async function detectLocation() {
  renderLoading(elements.weather, 'Определяем ваше местоположение…');
 
  try {
    const { lat, lon } = await getCurrentPosition();
    state.locations.push({
      id: CURRENT_LOCATION_ID,
      name: 'Текущее местоположение',
      lat,
      lon,
      isCurrent: true,
    });
    selectLocation(CURRENT_LOCATION_ID);
  } catch {
    // Форму поиска города подключим на следующем этапе
    renderEmpty(elements.weather, () => { elements.modal.hidden = false; });
    elements.modal.hidden = false;
  }
}
 
elements.refreshButton.addEventListener('click', loadWeather);
detectLocation();