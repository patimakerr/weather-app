const STORAGE_KEY = 'weather-app:state';
 
export function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
 
    if (!saved || !Array.isArray(saved.locations)) {
      return null;
    }
 
    return saved;
  } catch {
    return null;
  }
}
 
export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      locations: state.locations,
      activeId: state.activeId,
    }));
  } catch {
  }
}