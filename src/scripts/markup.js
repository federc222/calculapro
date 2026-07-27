// Calculadora de Markup / Recargo.
// Aplica un porcentaje sobre el costo del producto para obtener el precio
// de venta, y calcula el margen real sobre ese precio (que NO coincide con
// el markup, salvo cuando el markup es 0% o 100%).

import { formatMoney, parseNumber, formatPercent } from '../utils/format.js';

const form = document.getElementById('markup-form');
const resultados = document.getElementById('markup-results');
const visualizacion = document.getElementById('markup-visual');
const explicacionBox = document.getElementById('markup-explicacion');
const errorBox = document.getElementById('markup-error');

if (!form || !resultados || !errorBox) {
  console.warn('CalculaPro: faltan elementos del DOM para la calculadora de markup.');
}

function calcular() {
  errorBox.classList.add('alert--hidden');
  errorBox.textContent = '';

  const costo = parseNumber(document.getElementById('costo-markup').value);
  const markup = parseNumber(document.getElementById('porcentaje-markup').value);
  const iva = parseNumber(document.getElementById('iva-markup').value) ?? 0;

  // Validaciones
  if (costo === null || costo <= 0) {
    return mostrarError('Ingresa un costo del producto mayor a 0.');
  }
  if (markup === null || markup < 0) {
    return mostrarError('Ingresa un markup (recargo) mayor o igual a 0.');
  }
  if (iva < 0 || iva > 100) {
    return mostrarError('El IVA debe estar entre 0 y 100.');
  }

  // Fórmulas
  const precioSinIva = costo * (1 + markup / 100);
  const ganancia = precioSinIva - costo;
  const margenReal = precioSinIva > 0 ? (ganancia / precioSinIva) * 100 : 0;
  const precioFinal = precioSinIva * (1 + iva / 100);
  const importeIva = precioFinal - precioSinIva;

  // Resultados principales
  resultados.innerHTML = `
    <div class="result-card">
      <div class="result-card__label">Precio de venta sin IVA</div>
      <div class="result-card__value result-card__value--primary">${formatMoney(precioSinIva)}</div>
      <div class="result-card__sub">Costo ${formatMoney(costo)} + recargo ${formatPercent(markup, 1)}</div>
    </div>
    <div class="result-card">
      <div class="result-card__label">Ganancia por unidad</div>
      <div class="result-card__value result-card__value--success">${formatMoney(ganancia)}</div>
      <div class="result-card__sub">Por cada producto vendido</div>
    </div>
    <div class="result-card">
      <div class="result-card__label">Margen real</div>
      <div class="result-card__value">${formatPercent(margenReal)}</div>
      <div class="result-card__sub">Ganancia como % del precio de venta</div>
    </div>
    <div class="result-card">
      <div class="result-card__label">Precio final con IVA</div>
      <div class="result-card__value">${formatMoney(precioFinal)}</div>
      <div class="result-card__sub">IVA incluido: ${formatMoney(importeIva)}</div>
    </div>
  `;

  // Visualización costo → precio → ganancia
  const max = Math.max(costo, precioSinIva, 1);
  const pctCosto = Math.min(100, (costo / max) * 100);
  const pctGanancia = Math.min(100, (ganancia / max) * 100);

  visualizacion.innerHTML = `
    <div class="markup-flow">
      <div class="markup-flow__step">
        <div class="markup-flow__label">Costo</div>
        <div class="markup-flow__value">${formatMoney(costo)}</div>
        <div class="chart-bar__track" style="margin-top: 0.5rem;">
          <div class="chart-bar__fill chart-bar__fill--costs" style="width: ${pctCosto}%"></div>
        </div>
      </div>
      <div class="markup-flow__arrow" aria-hidden="true">→</div>
      <div class="markup-flow__step">
        <div class="markup-flow__label">Precio de venta</div>
        <div class="markup-flow__value markup-flow__value--primary">${formatMoney(precioSinIva)}</div>
        <div class="chart-bar__track" style="margin-top: 0.5rem;">
          <div class="chart-bar__fill chart-bar__fill--income" style="width: 100%"></div>
        </div>
      </div>
      <div class="markup-flow__arrow" aria-hidden="true">→</div>
      <div class="markup-flow__step">
        <div class="markup-flow__label">Ganancia</div>
        <div class="markup-flow__value markup-flow__value--success">${formatMoney(ganancia)}</div>
        <div class="chart-bar__track" style="margin-top: 0.5rem;">
          <div class="chart-bar__fill chart-bar__fill--profit" style="width: ${pctGanancia}%"></div>
        </div>
      </div>
    </div>
  `;

  explicacionBox.classList.remove('hidden');
  resultados.classList.remove('hidden');
  visualizacion.classList.remove('hidden');
}

function mostrarError(msg) {
  errorBox.textContent = msg;
  errorBox.classList.remove('alert--hidden');
  resultados.classList.add('hidden');
  visualizacion.classList.add('hidden');
  explicacionBox.classList.add('hidden');
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  calcular();
});

['costo-markup', 'porcentaje-markup', 'iva-markup'].forEach((id) => {
  const el = document.getElementById(id);
  if (el) {
    el.addEventListener('input', () => {
      if (resultados.children.length > 0) calcular();
    });
  }
});