// Calculadora de Margen de Ganancia.
// Calcula la ganancia bruta y neta, margen de ganancia y rentabilidad sobre el costo.

import { formatMoney, parseNumber, formatPercent } from '../utils/format.js';

const form = document.getElementById('margen-form');
const resultados = document.getElementById('margen-results');
const explicacionBox = document.getElementById('margen-explicacion');
const errorBox = document.getElementById('margen-error');

if (!form || !resultados || !explicacionBox || !errorBox) {
  console.warn('CalculaPro: faltan elementos del DOM para la calculadora de margen de ganancia.');
}

function calcular() {
  errorBox.classList.add('alert--hidden');
  errorBox.textContent = '';
  resultados.classList.add('hidden');
  explicacionBox.classList.add('hidden');

  try {
    const costo = parseNumber(document.getElementById('costo').value);
    const precio = parseNumber(document.getElementById('precio').value);
    const gastos = parseNumber(document.getElementById('gastos').value) ?? 0;

    // Validaciones
    if (costo === null || costo < 0) {
      return mostrarError('Ingresa el costo del producto como un número mayor o igual a 0.');
    }
    if (precio === null || precio <= 0) {
      return mostrarError('El precio de venta debe ser un número mayor a 0.');
    }
    if (gastos === null || gastos < 0) {
      return mostrarError('Los gastos adicionales deben ser un número mayor o igual a 0.');
    }
    if (costo === 0) {
      return mostrarError('El costo debe ser mayor a 0 para calcular la rentabilidad sobre el costo.');
    }

    // Cálculos
    const costoTotal = costo + gastos;
    const gananciaBruta = precio - costo;
    const gananciaNeta = precio - costoTotal;
    const margenGanancia = precio > 0 ? (gananciaNeta / precio) * 100 : 0;
    const rentabilidadCosto = costo > 0 ? (gananciaNeta / costo) * 100 : 0;

    // Resultados
    resultados.innerHTML = `
      <div class="result-card">
        <div class="result-card__label">Ganancia bruta</div>
        <div class="result-card__value result-card__value--success">${formatMoney(gananciaBruta)}</div>
        <div class="result-card__sub">Precio de venta - Costo</div>
      </div>
      <div class="result-card">
        <div class="result-card__label">Gastos adicionales</div>
        <div class="result-card__value">${formatMoney(gastos)}</div>
        <div class="result-card__sub">Gastos operativos por unidad</div>
      </div>
      <div class="result-card">
        <div class="result-card__label">Costo total</div>
        <div class="result-card__value">${formatMoney(costoTotal)}</div>
        <div class="result-card__sub">Costo + Gastos adicionales</div>
      </div>
      <div class="result-card">
        <div class="result-card__label">Ganancia neta</div>
        <div class="result-card__value result-card__value--success">${formatMoney(gananciaNeta)}</div>
        <div class="result-card__sub">Precio de venta - Costo total</div>
      </div>
      <div class="result-card">
        <div class="result-card__label">Margen de ganancia</div>
        <div class="result-card__value">${formatPercent(margenGanancia)}</div>
        <div class="result-card__sub">Ganancia neta como % del precio de venta</div>
      </div>
      <div class="result-card">
        <div class="result-card__label">Rentabilidad sobre el costo</div>
        <div class="result-card__value">${formatPercent(rentabilidadCosto)}</div>
        <div class="result-card__sub">Ganancia neta como % del costo</div>
      </div>
    `;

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

['costo', 'precio', 'gastos'].forEach((id) => {
  const el = document.getElementById(id);
  if (el) {
    el.addEventListener('input', () => {
      if (resultados.children.length > 0) calcular();
    });
  }
});