// Calculadora de Descuentos y Precio Final.
// Calcula el precio final después de aplicar un porcentaje de descuento
// sobre un precio original. Si se informa el costo del producto, también
// calcula la ganancia y el margen después del descuento.

import { formatMoney, parseNumber, formatPercent } from '../utils/format.js';

const form = document.getElementById('descuentos-form');
const resultados = document.getElementById('descuentos-results');
const explicacionBox = document.getElementById('descuentos-explicacion');
const errorBox = document.getElementById('descuentos-error');

if (!form || !resultados || !explicacionBox || !errorBox) {
  console.warn('CalculaPro: faltan elementos del DOM para la calculadora de descuentos.');
}

function calcular() {
  errorBox.classList.add('alert--hidden');
  errorBox.textContent = '';
  resultados.classList.add('hidden');
  explicacionBox.classList.add('hidden');

  try {
    const precioOriginal = parseNumber(document.getElementById('precio-original').value);
    const descuento = parseNumber(document.getElementById('descuento').value);
    const costoProductoRaw = document.getElementById('costo-producto').value;
    const costoProducto = parseNumber(costoProductoRaw); // null si está vacío

    // Validaciones
    if (precioOriginal === null || precioOriginal <= 0) {
      return mostrarError('Ingresa el precio original como un número mayor a 0.');
    }
    if (descuento === null || descuento < 0) {
      return mostrarError('Ingresa el descuento como un número mayor o igual a 0.');
    }
    if (descuento >= 100) {
      return mostrarError('El descuento debe ser menor que 100.');
    }
    // El costo del producto es opcional; solo se valida si se ingresó
    if (costoProducto !== null) {
      if (costoProducto < 0) {
        return mostrarError('El costo del producto debe ser un número mayor o igual a 0.');
      }
      if (costoProducto > precioOriginal) {
        return mostrarError('El costo del producto no puede ser mayor que el precio original.');
      }
    }

    // Cálculos principales
    const precioDescuento = (precioOriginal * descuento) / 100;
    const precioFinal = precioOriginal - precioDescuento;
    const incluyeCosto = costoProducto !== null;

    // Cálculo de ganancia/margen solo si se ingresó el costo
    const gananciaFinal = incluyeCosto ? precioFinal - costoProducto : null;
    const margenFinal = incluyeCosto
      ? precioFinal > 0 ? (gananciaFinal / precioFinal) * 100 : 0
      : null;

    // Render de resultados
    if (incluyeCosto) {
      resultados.innerHTML = `
        <div class="result-card">
          <div class="result-card__label">Precio final</div>
          <div class="result-card__value result-card__value--primary">${formatMoney(precioFinal)}</div>
          <div class="result-card__sub">Precio original con el ${formatPercent(descuento, 1)} de descuento</div>
        </div>
        <div class="result-card">
          <div class="result-card__label">Descuento aplicado</div>
          <div class="result-card__value result-card__value--success">${formatMoney(precioDescuento)}</div>
          <div class="result-card__sub">Ahorro para el cliente</div>
        </div>
        <div class="result-card">
          <div class="result-card__label">Precio original</div>
          <div class="result-card__value">${formatMoney(precioOriginal)}</div>
          <div class="result-card__sub">Precio antes del descuento</div>
        </div>
        <div class="result-card">
          <div class="result-card__label">Costo del producto</div>
          <div class="result-card__value">${formatMoney(costoProducto)}</div>
          <div class="result-card__sub">Lo que te cuesta producirlo o comprarlo</div>
        </div>
        <div class="result-card">
          <div class="result-card__label">Ganancia después del descuento</div>
          <div class="result-card__value result-card__value--success">${formatMoney(gananciaFinal)}</div>
          <div class="result-card__sub">Precio final - Costo del producto</div>
        </div>
        <div class="result-card">
          <div class="result-card__label">Margen final</div>
          <div class="result-card__value">${formatPercent(margenFinal)}</div>
          <div class="result-card__sub">Ganancia como % del precio final</div>
        </div>
      `;
    } else {
      resultados.innerHTML = `
        <div class="result-card">
          <div class="result-card__label">Precio final</div>
          <div class="result-card__value result-card__value--primary">${formatMoney(precioFinal)}</div>
          <div class="result-card__sub">Precio original con el ${formatPercent(descuento, 1)} de descuento</div>
        </div>
        <div class="result-card">
          <div class="result-card__label">Descuento aplicado</div>
          <div class="result-card__value result-card__value--success">${formatMoney(precioDescuento)}</div>
          <div class="result-card__sub">Ahorro para el cliente</div>
        </div>
        <div class="result-card">
          <div class="result-card__label">Precio original</div>
          <div class="result-card__value">${formatMoney(precioOriginal)}</div>
          <div class="result-card__sub">Precio antes del descuento</div>
        </div>
      `;
    }

    explicacionBox.classList.remove('hidden');
    resultados.classList.remove('hidden');
  } catch (err) {
    mostrarError(err.message);
  }
}

function mostrarError(msg) {
  errorBox.textContent = msg;
  errorBox.classList.remove('alert--hidden');
  resultados.classList.add('hidden');
  explicacionBox.classList.add('hidden');
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  calcular();
});

['precio-original', 'descuento', 'costo-producto'].forEach((id) => {
  const el = document.getElementById(id);
  if (el) {
    el.addEventListener('input', () => {
      if (resultados.children.length > 0) calcular();
    });
  }
});
