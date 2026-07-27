// Calculadora de Precio por Unidad.
// Calcula cuánto cuesta realmente cada unidad cuando se compra un
// pack, caja o lote, sumando el precio total y los gastos adicionales
// y dividiendo el costo total por la cantidad de unidades.

import { formatMoney, parseNumber } from '../utils/format.js';

const form = document.getElementById('precio-unidad-form');
const resultados = document.getElementById('precio-unidad-results');
const explicacionBox = document.getElementById('precio-unidad-explicacion');
const errorBox = document.getElementById('precio-unidad-error');

if (!form || !resultados || !explicacionBox || !errorBox) {
  console.warn('CalculaPro: faltan elementos del DOM para la calculadora de precio por unidad.');
}

function calcular() {
  errorBox.classList.add('alert--hidden');
  errorBox.textContent = '';
  resultados.classList.add('hidden');
  explicacionBox.classList.add('hidden');

  try {
    const precioTotal = parseNumber(document.getElementById('precio-total').value);
    const unidades = parseNumber(document.getElementById('cantidad-unidades').value);
    const gastosRaw = document.getElementById('gastos-adicionales').value;
    const gastosNum = parseNumber(gastosRaw); // null si está vacío
    const gastos = parseNumber(gastosRaw) ?? 0; // vacío se interpreta como 0

    // Validaciones
    if (precioTotal === null || precioTotal <= 0) {
      return mostrarError('Ingresa el precio total de compra como un número mayor a 0.');
    }
    if (unidades === null || unidades < 1) {
      return mostrarError('Ingresa la cantidad de unidades como un número entero mayor o igual a 1.');
    }
    // Los gastos adicionales son opcionales; solo se validan si fueron ingresados
    if (gastosNum !== null && gastosNum < 0) {
      return mostrarError('Los gastos adicionales deben ser un número mayor o igual a 0.');
    }

    // Cálculos
    const costoTotal = precioTotal + gastos;
    const precioPorUnidad = costoTotal / unidades;
    const gastoPorUnidad = gastos / unidades;

    // Resultados
    resultados.innerHTML = `
      <div class="result-card">
        <div class="result-card__label">Precio por unidad</div>
        <div class="result-card__value result-card__value--primary">${formatMoney(precioPorUnidad)}</div>
        <div class="result-card__sub">Lo que te cuesta realmente cada unidad</div>
      </div>
      <div class="result-card">
        <div class="result-card__label">Costo total</div>
        <div class="result-card__value">${formatMoney(costoTotal)}</div>
        <div class="result-card__sub">Precio de compra más gastos adicionales</div>
      </div>
      <div class="result-card">
        <div class="result-card__label">Gasto por unidad</div>
        <div class="result-card__value">${formatMoney(gastoPorUnidad)}</div>
        <div class="result-card__sub">Cuánto representa cada unidad de los gastos adicionales</div>
      </div>
      <div class="result-card">
        <div class="result-card__label">Precio del pack/lote</div>
        <div class="result-card__value">${formatMoney(precioTotal)}</div>
        <div class="result-card__sub">Precio original de compra sin gastos adicionales</div>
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

['precio-total', 'cantidad-unidades', 'gastos-adicionales'].forEach((id) => {
  const el = document.getElementById(id);
  if (el) {
    el.addEventListener('input', () => {
      if (resultados.children.length > 0) calcular();
    });
  }
});
