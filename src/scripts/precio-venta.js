// Calculadora de precio de venta.
// Soporta dos modos:
//   - 'margen' : margen sobre el Precio final (precio / (1 - margen))
//   - 'recargo': recargo porcentual sobre el Costo (costo * (1 + recargo))

import { formatMoney, parseNumber, formatPercent } from '../utils/format.js';

const form = document.getElementById('precio-form');
const modeRadios = document.querySelectorAll('input[name="modo"]');
const labelTipo = document.getElementById('label-tipo');
const labelGanancia = document.getElementById('label-ganancia');
const errorBox = document.getElementById('error');
const resultsContainer = document.getElementById('results');
const suggestionsContainer = document.getElementById('price-suggestions');

// Si falta algún elemento crítico, abortar silenciosamente en lugar de romper la página.
if (!form || !errorBox || !resultsContainer || !suggestionsContainer) {
  console.warn('CalculaPro: faltan elementos del DOM para la calculadora de precio de venta.');
}

// Texto fijo del label "Ganancia por unidad" (no cambia entre modos).
const LABEL_GANANCIA = 'Ganancia por unidad';

/**
 * Genera un precio "redondo" basado en psicología de precios (ej. 9.99, 49.99).
 */
function sugerirPrecios(precio) {
  if (!Number.isFinite(precio) || precio <= 0) return [];

  const base = Math.ceil(precio);
  const decena = Math.ceil(base / 10) * 10;
  const centena = Math.ceil(base / 100) * 100;

  const candidatos = [
    decena - 1,
    decena,
    decena + 9,
    decena + 49,
    decena + 99,
    centena - 1,
    centena + 99,
  ];

  const validos = candidatos
    .filter((n) => n >= Math.ceil(precio))
    .map((n) => n + 0.99);

  const unicos = [...new Set(validos.map((n) => Number(n.toFixed(2))))];

  let i = 1;
  while (unicos.length < 3 && i < 10) {
    const candidato = Math.ceil(precio / i) * i + 0.99;
    const red = Number(candidato.toFixed(2));
    if (!unicos.includes(red) && red >= precio) unicos.push(red);
    i++;
  }

  return unicos.slice(0, 3);
}

function obtenerModo() {
  const checked = document.querySelector('input[name="modo"]:checked');
  return checked ? checked.value : 'margen';
}

function formatearInputs() {
  if (!labelTipo) return;
  const modo = obtenerModo();
  labelTipo.textContent = modo === 'margen' ? 'Margen deseado' : 'Recargo deseado';
}

function calcularPrecioVenta() {
  errorBox.classList.add('alert--hidden');
  errorBox.textContent = '';

  const costo = parseNumber(document.getElementById('costo').value);
  const costosAdic = parseNumber(document.getElementById('costos-adicionales').value) ?? 0;
  const porcentaje = parseNumber(document.getElementById('porcentaje').value);
  const iva = parseNumber(document.getElementById('iva').value) ?? 0;
  const modo = obtenerModo();

  // Validaciones
  if (costo === null || costo < 0) {
    return mostrarError('Ingresa un costo del producto válido.');
  }
  if (porcentaje === null || porcentaje < 0) {
    return mostrarError('Ingresa un porcentaje válido (0 o más).');
  }
  if (modo === 'margen' && porcentaje >= 100) {
    return mostrarError('El margen debe ser menor que 100%.');
  }
  if (iva < 0) {
    return mostrarError('El IVA no puede ser negativo.');
  }

  const costoTotal = costo + costosAdic;

  let precioSinIva, gananciaUnidad;
  if (modo === 'margen') {
    precioSinIva = costoTotal / (1 - porcentaje / 100);
    gananciaUnidad = precioSinIva - costoTotal;
  } else {
    precioSinIva = costoTotal * (1 + porcentaje / 100);
    gananciaUnidad = precioSinIva - costoTotal;
  }

  const precioConIva = precioSinIva * (1 + iva / 100);
  const ivaPagado = precioConIva - precioSinIva;

  // Render de resultados
  resultsContainer.innerHTML = `
    <div class="result-card">
      <div class="result-card__label">Precio sin IVA</div>
      <div class="result-card__value result-card__value--primary">${formatMoney(precioSinIva)}</div>
      <div class="result-card__sub">${modo === 'margen' ? 'Margen del' : 'Recargo del'} ${formatPercent(porcentaje, 1)}</div>
    </div>
    <div class="result-card">
      <div class="result-card__label">${LABEL_GANANCIA}</div>
      <div class="result-card__value result-card__value--success">${formatMoney(gananciaUnidad)}</div>
      <div class="result-card__sub">Sobre costo total ${formatMoney(costoTotal)}</div>
    </div>
    <div class="result-card">
      <div class="result-card__label">Precio final (con IVA)</div>
      <div class="result-card__value">${formatMoney(precioConIva)}</div>
      <div class="result-card__sub">IVA incluido: ${formatMoney(ivaPagado)}</div>
    </div>
  `;

  // Sugerencias de precios redondos
  const sugerencias = sugerirPrecios(precioConIva);
  if (sugerencias.length > 0) {
    suggestionsContainer.innerHTML = sugerencias
      .map(
        (p) => `
      <div class="price-suggestion">
        <div class="price-suggestion__label">Sugerencia</div>
        <div class="price-suggestion__value">${formatMoney(p)}</div>
        <div class="price-suggestion__sub">${formatMoney(p - precioConIva)} más</div>
      </div>
    `
      )
      .join('');
  } else {
    suggestionsContainer.innerHTML = '';
  }

  resultsContainer.classList.remove('hidden');
}

function mostrarError(msg) {
  errorBox.textContent = msg;
  errorBox.classList.remove('alert--hidden');
  resultsContainer.classList.add('hidden');
  suggestionsContainer.innerHTML = '';
}

// ---- Eventos ----

// Cambio de modo (margen <-> recargo)
modeRadios.forEach((r) =>
  r.addEventListener('change', () => {
    formatearInputs();
    if (resultsContainer.children.length > 0) calcularPrecioVenta();
  })
);

// Submit del formulario
form.addEventListener('submit', (e) => {
  e.preventDefault();
  calcularPrecioVenta();
});

// Recalcular en vivo cuando ya hay resultados en pantalla
['costo', 'costos-adicionales', 'porcentaje', 'iva'].forEach((id) => {
  const el = document.getElementById(id);
  if (el) {
    el.addEventListener('input', () => {
      if (resultsContainer.children.length > 0) calcularPrecioVenta();
    });
  }
});

// Estado inicial
formatearInputs();