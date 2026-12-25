export function createModal(modalElement, { onOpen, onClose } = {}) {
  const textElement = modalElement.querySelector('#modal-text');
  let isRequired = false;
 
  function open({ text = 'Начните вводить название и выберите город из списка.', required = false } = {}) {
    isRequired = required;
    textElement.textContent = text;
    modalElement.classList.toggle('modal--required', required);
    modalElement.hidden = false;
    document.body.classList.add('modal-open');
    onOpen?.();
  }
 
  function close() {
    modalElement.hidden = true;
    document.body.classList.remove('modal-open');
    isRequired = false;
    onClose?.();
  }
 
  function tryClose() {
    if (!isRequired) {
      close();
    }
  }
 
  modalElement.querySelectorAll('[data-close]').forEach((element) => {
    element.addEventListener('click', tryClose);
  });
 
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !modalElement.hidden) {
      tryClose();
    }
  });
 
  return { open, close };
}