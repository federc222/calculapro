// Calculadora de Precio Mínimo de Venta.
// Calcula el precio más bajo al que se puede vender un producto cubriendo
// el costo, los gastos adicionales, las comisiones, los impuestos y
// alcanzando la ganancia mínima deseada.

import { formatMoney, parseNumber, formatPercent } from '../utils/format.js';

const form = document.getElementById('precio-minimo-form');
const resultados = document.getElementById('precio-minimo-results');
const explicacionBox = document.getElementById('precio-minimo-explicacion');
const errorBox = document.getElementById('precio-minimo-error');

if (!form || !resultados || !explicacionBox || !errorBox) {
  console.warn('CalculaPro: faltan elementos del DOM para la calculadora de precio mínimo de venta.');
}

function calcular() {
  errorBox.classList.add('alert--hidden');
  errorBox.textContent = '';
  resultados.classList.add('hidden');
  explicacionBox.classList.add('hidden');

  try {
    const costo = parseNumber(document.getElementById('costo-producto').value);
    const gastosAdicionales = parseNumber(document.getElementById('gastos-adicionales').value) ?? 0;
    const comision = parseNumber(document.getElementById('comision-venta').value) ?? 0;
    const impuestos = parseNumber(document.getElementById('impuestos').value) ?? 0;
    const gananciaMinima = parseNumber(document.getElementById('ganancia-minima').value) ?? 0;

    // Validaciones
    if (costo === null || costo <= 0) {
      return mostrarError('Ingresa el costo del producto como un número mayor a 0.');
    }
    if (gastosAdicionales === null || gastosAdicionales < 0) {
      return mostrarError('Los gastos adicionales deben ser un número mayor o igual a 0.');
    }
    if (comision === null || comision < 0 || comision > 99.99) {
      return mostrarError('La comisión de venta debe estar entre 0 y 99.99%.');
    }
    if (impuestos === null || impuestos < 0 || impuestos > 99.99) {
      return mostrarError('Los impuestos deben estar entre 0 y 99.99%.');
    }
    if (gananciaMinima === null || gananciaMinima < 0 || gananciaMinima > 99.99) {
      return mostrarError('La ganancia mínima deseada debe estar entre 0 y 99.99%.');
    }

    const porcentajeTotal = comision + impuestos + gananciaMinima;
    if (porcentajeTotal >= 100) {
      return mostrarError('La suma de comisión, impuestos y ganancia mínima debe ser menor al 100%.');
    }

    // Cálculos
    const costoBaseTotal = costo + gastosAdicionales;
    const precioMinimo = costoBaseTotal / (1 - porcentajeTotal / 100);
    const importeComision = (precioMinimo * comision) / 100;
    const importeImpuestos = (precioMinimo * impuestos) / 100;
    const importeGanancia = (precioMinimo * gananciaMinima) / 100;
    const margenFinal = precioMinimo > 0 ? (importeGanancia / precioMinimo) * 100 : 0;

    // Resultados
    resultados.innerHTML = `
      <div class="result-card">
        <div class="result-card__label">Precio mínimo de venta</div>
        <div class="result-card__value result-card__value--primary">${formatMoney(precioMinimo)}</div>
        <div class="result-card__sub">Lo mínimo que podés cobrar para alcanzar tu ganancia objetivo</div>
      </div>
      <div class="result-card">
        <div class="result-card__label">Costo base total</div>
        <div class="result-card__value">${formatMoney(costoBaseTotal)}</div>
        <div class="result-card__sub">Costo del producto + gastos adicionales</div>
      </div>
      <div class="result-card">
        <div class="result-card__label">Comisión de venta</div>
        <div class="result-card__value">${formatMoney(importeComision)}</div>
        <div class="result-card__sub">${formatPercent(comision, 1)} del precio de venta</div>
      </div>
      <div class="result-card">
        <div class="result-card__label">Impuestos</div>
        <div class="result-card__value">${formatMoney(importeImpuestos)}</div>
        <div class="result-card__sub">${formatPercent(impuestos, 1)} del precio de venta</div>
      </div>
      <div class="result-card">
        <div class="result-card__label">Ganancia mínima</div>
        <div class="result-card__value result-card__value--success">${formatMoney(importeGanancia)}</div>
        <div class="result-card__sub">${formatPercent(gananciaMinima, 1)} del precio de venta</div>
      </div>
      <div class="result-card">
        <div class="result-card__label">Margen final</div>
        <div class="result-card__value">${formatPercent(margenFinal)}</div>
        <div class="result-card__sub">Ganancia como % del precio de venta</div>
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

['costo-producto', 'gastos-adicionales', 'comision-venta', 'impuestos', 'ganancia-minima'].forEach((id) => {
  const el = document.getElementById(id);
  if (el) {
    el.addEventListener('input', () => {
      if (resultados.children.length > 0) calcular();
    });
  }
});
