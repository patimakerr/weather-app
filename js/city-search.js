import { searchCities } from './api.js';
import { renderSuggestions } from './ui.js';
 
const MIN_QUERY_LENGTH = 2;
const DEBOUNCE_MS = 300;
 
export function initCitySearch({ form, input, list, errorElement, submitButton, onSubmit }) {
  let selectedCity = null;
  let cities = [];
  let activeIndex = -1;
  let debounceTimer = null;
  let searchController = null;
 
  function showError(message) {
    errorElement.textContent = message;
    input.classList.toggle('city-form__input--invalid', Boolean(message));
  }
 
  function hideSuggestions() {
    list.hidden = true;
    list.replaceChildren();
    activeIndex = -1;
  }
 
  function showCities() {
    renderSuggestions(list, { status: 'success', cities, activeIndex, onPick: pickCity });
  }
 
  function pickCity(city) {
    selectedCity = city;
    input.value = city.name;
    showError('');
    hideSuggestions();
  }
 
  async function runSearch(query) {
    searchController?.abort();
    searchController = new AbortController();
    const { signal } = searchController;
 
    renderSuggestions(list, { status: 'loading' });
 
    try {
      cities = await searchCities(query, signal);
      activeIndex = -1;
      showCities();
    } catch {
      if (!signal.aborted) {
        renderSuggestions(list, { status: 'error' });
      }
    }
  }
 
  function handleInput() {
    selectedCity = null;
    showError('');
    clearTimeout(debounceTimer);
 
    const query = input.value.trim();
    if (query.length < MIN_QUERY_LENGTH) {
      searchController?.abort();
      hideSuggestions();
      return;
    }
 
    debounceTimer = setTimeout(() => runSearch(query), DEBOUNCE_MS);
  }
 
  function handleKeydown(event) {
    if (list.hidden || cities.length === 0) return;
 
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      activeIndex = (activeIndex + 1) % cities.length;
      showCities();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      activeIndex = (activeIndex - 1 + cities.length) % cities.length;
      showCities();
    } else if (event.key === 'Enter' && activeIndex >= 0) {
      event.preventDefault();
      pickCity(cities[activeIndex]);
    }
  }
 
  function normalize(text) {
    return text.toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
  }
 
  async function findExactCity(query) {
    if (selectedCity && normalize(selectedCity.name) === normalize(query)) {
      return selectedCity;
    }
 
    const results = await searchCities(query);
    return results.find((city) => normalize(city.name) === normalize(query)) ?? null;
  }
 
  async function handleSubmit(event) {
    event.preventDefault();
    hideSuggestions();
 
    const query = input.value.replace(/\s+/g, ' ').trim();
    if (!query) {
      showError('Введите название города');
      return;
    }
 
    submitButton.disabled = true;
    submitButton.textContent = 'Проверяем…';
 
    try {
      const city = await findExactCity(query);
 
      if (!city) {
        showError('Такой город не найден. Выберите город из выпадающего списка');
        return;
      }
 
      const errorMessage = onSubmit(city);
      if (errorMessage) {
        showError(errorMessage);
      }
    } catch {
      showError('Не удалось проверить город. Попробуйте ещё раз');
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = 'Добавить';
    }
  }
 
  input.addEventListener('input', handleInput);
  input.addEventListener('keydown', handleKeydown);
  input.addEventListener('blur', hideSuggestions);
  form.addEventListener('submit', handleSubmit);
 
  return {
    reset() {
      clearTimeout(debounceTimer);
      searchController?.abort();
      form.reset();
      selectedCity = null;
      cities = [];
      showError('');
      hideSuggestions();
    },
    focus() {
      input.focus();
    },
  };
}