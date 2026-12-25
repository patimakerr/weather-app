export function formatTemp(value) {
  const rounded = Math.round(value);
  if (rounded === 0) return '0°';
  return `${rounded > 0 ? '+' : ''}${rounded}°`;
}
 
export function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
 
export function formatDayName(dateString, index) {
  if (index === 0) return 'Сегодня';
  if (index === 1) return 'Завтра';
  const date = new Date(`${dateString}T00:00`);
  return capitalize(date.toLocaleDateString('ru-RU', { weekday: 'long' }));
}
 
export function formatDate(dateString) {
  const date = new Date(`${dateString}T00:00`);
  return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
}