// Calculadora de Costo Real por Unidad.
// Calcula el costo total incluyendo envío y otros gastos, y el costo por unidad.

import { formatMoney, parseNumber } from '../utils/format.js';

const form = document.getElementById('costo-real-form');
const resultados = document.getElementById('costo-real-results');
const explicacionBox = document.getElementById('costo-real-explicacion');
const errorBox = document.getElementById('costo-real-error');

if (!form || !resultados || !explicacionBox || !errorBox) {
  console.warn('CalculaPro: faltan elementos del DOM para la calculadora de costo real por unidad.');
}

function calcular() {
  errorBox.classList.add('alert--hidden');
  errorBox.textContent = '';
  resultados.classList.add('hidden');
  explicacionBox.classList.add('hidden');

  try {
    const costoCompra = parseNumber(document.getElementById('costo-compra').value);
    const cantidadUnidades = parseNumber(document.getElementById('cantidad-unidades').value);
    const costoEnvio = parseNumber(document.getElementById('costo-envio').value) ?? 0;
    const otrosGastos = parseNumber(document.getElementById('otros-gastos').value) ?? 0;

    // Validaciones
    if (costoCompra === null || costoCompra <= 0) {
      return mostrarError('Ingresa el costo total de compra como un número mayor a 0.');
    }
    if (cantidadUnidades === null || cantidadUnidades < 1) {
      return mostrarError('Ingresa la cantidad de unidades como un número entero mayor a 0.');
    }
    if (costoEnvio === null || costoEnvio < 0) {
      return mostrarError('Ingresa el costo de envío como un número mayor o igual a 0.');
    }
    if (otrosGastos === null || otrosGastos < 0) {
      return mostrarError('Ingresa los otros gastos como un número mayor o igual a 0.');
    }

    // Cálculos
    const gastosAdicionales = costoEnvio + otrosGastos;
    const costoTotalReal = costoCompra + gastosAdicionales;
    const costoRealPorUnidad = costoTotalReal / cantidadUnidades;

    // Resultados
    resultados.innerHTML = `
      <div class="result-card">
        <div class="result-card__label">Costo de compra</div>
        <div class="result-card__value">${formatMoney(costoCompra)}</div>
        <div class="result-card__sub">Lo que pagaste por la compra total</div>
      </div>
      <div class="result-card">
        <div class="result-card__label">Gastos adicionales</div>
        <div class="result-card__value">${formatMoney(gastosAdicionales)}</div>
        <div class="result-card__sub">Envío + Otros gastos</div>
      </div>
      <div class="result-card">
        <div class="result-card__label">Costo total real</div>
        <div class="result-card__value result-card__value--primary">${formatMoney(costoTotalReal)}</div>
        <div class="result-card__sub">Costo de compra + Gastos adicionales</div>
      </div>
      <div class="result-card">
        <div class="result-card__label">Costo real por unidad</div>
        <div class="result-card__value result-card__value--success">${formatMoney(costoRealPorUnidad)}</div>
        <div class="result-card__sub">Costo total dividido por la cantidad de unidades</div>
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

['costo-compra', 'cantidad-unidades', 'costo-envio', 'otros-gastos'].forEach((id) => {
  const el = document.getElementById(id);
  if (el) {
    el.addEventListener('input', () => {
      if (resultados.children.length > 0) calcular();
    });
  }
});