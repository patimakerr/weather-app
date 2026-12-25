export function createElement(tag, options = {}, children = []) {
  const element = document.createElement(tag);
  const { className, text, attrs, on } = options;
 
  if (className) {
    element.className = className;
  }
 
  if (text !== undefined) {
    element.textContent = text;
  }
 
  if (attrs) {
    Object.entries(attrs).forEach(([name, value]) => element.setAttribute(name, value));
  }
 
  if (on) {
    Object.entries(on).forEach(([event, handler]) => element.addEventListener(event, handler));
  }
 
  [].concat(children)
    .filter(Boolean)
    .forEach((child) => element.append(child));
 
  return element;
}