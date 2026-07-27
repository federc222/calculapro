// Mejora visual de los radio-option: al cambiar selección, marcar el activo.
document.querySelectorAll('[data-radio]').forEach((option) => {
  const input = option.querySelector('input[type="radio"]');
  if (!input) return;
  input.addEventListener('change', () => {
    const name = input.name;
    document.querySelectorAll(`input[name="${name}"]`).forEach((i) => {
      const parent = i.closest('[data-radio]');
      if (parent) parent.classList.toggle('radio-option--active', i.checked);
    });
  });
});
