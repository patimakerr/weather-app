import { createElement } from './dom.js';
import { describeWeather } from './weather-codes.js';
import { formatTemp, formatDayName, formatDate } from './format.js';
 
/*Вспомогательные функции форматирования*/
 
function formatTemp(value) {
  const rounded = Math.round(value);
  if (rounded === 0) return '0°';
  return `${rounded > 0 ? '+' : ''}${rounded}°`;
}
 
function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
 
function formatDayName(dateString, index) {
  if (index === 0) return 'Сегодня';
  if (index === 1) return 'Завтра';
  const date = new Date(`${dateString}T00:00`);
  return capitalize(date.toLocaleDateString('ru-RU', { weekday: 'long' }));
}
 
function formatDate(dateString) {
  const date = new Date(`${dateString}T00:00`);
  return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
}
 
/*Вкладки городов*/
 
export function renderTabs(container, locations, activeId, { onSelect, onRemove }) {
  const tabs = locations.map((location) => {
    const isActive = location.id === activeId;
 
    const selectButton = createElement('button', {
      className: 'tab__btn',
      text: location.isCurrent ? `📍 ${location.name}` : location.name,
      attrs: { type: 'button', 'aria-pressed': String(isActive) },
      on: { click: () => onSelect(location.id) },
    });
 
    const removeButton = location.isCurrent ? null : createElement('button', {
      className: 'tab__remove',
      text: '×',
      attrs: { type: 'button', 'aria-label': `Удалить город ${location.name}` },
      on: { click: () => onRemove(location.id) },
    });
 
    return createElement('div', { className: isActive ? 'tab tab--active' : 'tab' }, [
      selectButton,
      removeButton,
    ]);
  });
 
  container.replaceChildren(...tabs);
  container.querySelector('.tab--active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
 
/*Состояния: загрузка, ошибка, пусто*/
 
export function renderLoading(container, text = 'Загружаем прогноз погоды…') {
  container.replaceChildren(
    createElement('div', { className: 'card state state--loading' }, [
      createElement('div', { className: 'spinner', attrs: { 'aria-hidden': 'true' } }),
      createElement('p', { className: 'state__text', text }),
    ]),
  );
}
 
export function renderError(container, message, onRetry) {
  container.replaceChildren(
    createElement('div', { className: 'card state state--error' }, [
      createElement('div', { className: 'state__icon', text: 'Ошибка' }),
      createElement('h2', { className: 'state__title', text: 'Не удалось загрузить прогноз' }),
      createElement('p', { className: 'state__text', text: message }),
      createElement('button', {
        className: 'btn btn--primary',
        text: 'Повторить',
        attrs: { type: 'button' },
        on: { click: onRetry },
      }),
    ]),
  );
}
 
export function renderEmpty(container, onAdd) {
  container.replaceChildren(
    createElement('div', { className: 'card state' }, [
      createElement('div', { className: 'state__icon', text: '🏙️' }),
      createElement('h2', { className: 'state__title', text: 'Нет выбранных городов' }),
      createElement('p', { className: 'state__text', text: 'Добавьте город, чтобы увидеть прогноз погоды.' }),
      createElement('button', {
        className: 'btn btn--primary',
        text: 'Добавить город',
        attrs: { type: 'button' },
        on: { click: onAdd },
      }),
    ]),
  );
}
 
/*Прогноз погоды */
 
function createCurrentCard(location, current) {
  const weather = describeWeather(current.weather_code);
  const updatedAt = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
 
  const info = createElement('div', {}, [
    createElement('h2', { className: 'current__title', text: location.name }),
    location.region
      ? createElement('p', { className: 'current__region', text: location.region })
      : null,
    createElement('div', { className: 'current__main' }, [
      createElement('span', { className: 'current__icon', text: weather.icon, attrs: { 'aria-hidden': 'true' } }),
      createElement('span', { className: 'current__temp', text: formatTemp(current.temperature_2m) }),
    ]),
    createElement('p', { className: 'current__desc', text: weather.text }),
  ]);
 
  const details = createElement('ul', { className: 'current__details' }, [
    createElement('li', { text: 'Ощущается как ' }, createElement('strong', { text: formatTemp(current.apparent_temperature) })),
    createElement('li', { text: 'Влажность ' }, createElement('strong', { text: `${current.relative_humidity_2m}%` })),
    createElement('li', { text: 'Ветер ' }, createElement('strong', { text: `${Math.round(current.wind_speed_10m)} м/с` })),
  ]);
 
  const updated = createElement('p', { className: 'current__updated', text: `Обновлено в ${updatedAt}` });
 
  return createElement('article', { className: 'card current' }, [info, details, updated]);
}
 
function createDayCard(daily, index) {
  const weather = describeWeather(daily.weather_code[index]);
  const rain = daily.precipitation_probability_max[index];
 
  return createElement('article', { className: 'card day' }, [
    createElement('h3', { className: 'day__name', text: formatDayName(daily.time[index], index) }),
    createElement('p', { className: 'day__date', text: formatDate(daily.time[index]) }),
    createElement('span', { className: 'day__icon', text: weather.icon, attrs: { 'aria-hidden': 'true' } }),
    createElement('p', { className: 'day__desc', text: weather.text }),
    createElement('p', { className: 'day__temps', text: `${formatTemp(daily.temperature_2m_max[index])} ` }, [
      createElement('span', { className: 'day__min', text: formatTemp(daily.temperature_2m_min[index]) }),
    ]),
    createElement('p', { className: 'day__rain', text: `Осадки: ${rain ?? 0}%` }),
  ]);
}
 
export function renderWeather(container, location, data) {
  const days = data.daily.time.map((_, index) => createDayCard(data.daily, index));
 
  container.replaceChildren(
    createCurrentCard(location, data.current),
    createElement('div', { className: 'days' }, days),
  );
}

/*Выпадающий список городов*/
 
export function renderSuggestions(list, { status, cities = [], activeIndex = -1, onPick }) {
  let items;
 
  if (status === 'loading') {
    items = [createElement('li', { className: 'suggestions__info', text: 'Ищем города…' })];
  } else if (status === 'error') {
    items = [createElement('li', { className: 'suggestions__info', text: 'Не удалось загрузить список городов' })];
  } else if (cities.length === 0) {
    items = [createElement('li', { className: 'suggestions__info', text: 'Город не найден' })];
  } else {
    items = cities.map((city, index) => createElement('li', {
      className: 'suggestions__item',
      attrs: { role: 'option', 'aria-selected': String(index === activeIndex) },
      on: {
        mousedown: (event) => {
          event.preventDefault();
          onPick(city);
        },
      },
    }, [
      createElement('span', { className: 'suggestions__name', text: city.name }),
      createElement('span', { className: 'suggestions__region', text: city.region }),
    ]));
  }
 
  list.replaceChildren(...items);
  list.hidden = false;
}