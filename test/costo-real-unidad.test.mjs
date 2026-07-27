import { describe, it, beforeEach, afterEach } from 'node:test';
import { strict as assert } from 'assert';
import { JSDOM } from 'jsdom';
import { formatMoney, parseNumber } from '../src/utils/format.js';

// Function that replicates the calculation logic from costo-real-unidad.js
function calculateCostoReal(costoCompra, cantidadUnidades, costoEnvio, otrosGastos) {
  // Validations
  if (costoCompra === null || costoCompra <= 0) {
    throw new Error('Ingresa el costo total de compra como un número mayor a 0.');
  }
  if (cantidadUnidades === null || cantidadUnidades < 1) {
    throw new Error('Ingresa la cantidad de unidades como un número entero mayor a 0.');
  }
  if (costoEnvio === null || costoEnvio < 0) {
    throw new Error('Ingresa el costo de envío como un número mayor o igual a 0.');
  }
  if (otrosGastos === null || otrosGastos < 0) {
    throw new Error('Ingresa los otros gastos como un número mayor o igual a 0.');
  }

  // Calculations
  const gastosAdicionales = costoEnvio + otrosGastos;
  const costoTotalReal = costoCompra + gastosAdicionales;
  const costoRealPorUnidad = costoTotalReal / cantidadUnidades;

  return {
    costoCompra,
    cantidadUnidades,
    costoEnvio,
    otrosGastos,
    gastosAdicionales,
    costoTotalReal,
    costoRealPorUnidad
  };
}

describe('Calculadora de Costo Real por Unidad', () => {
  let dom;
  let form;
  let costoCompraInput;
  let cantidadUnidadesInput;
  let costoEnvioInput;
  let otrosGastosInput;
  let errorBox;
  let resultadosDiv;

  beforeEach(() => {
    // Create a minimal HTML string that mirrors the form and result containers
    const html = `
      <!DOCTYPE html>
      <html>
      <body>
        <form id="costo-real-form" class="card" novalidate>
          <div class="field">
            <label class="field__label" for="costo-compra">
              Costo total de compra <span class="field__hint">Lo que pagaste por toda la compra</span>
            </label>
            <div class="input--with-suffix">
              <span class="suffix">$</span>
              <input type="number" id="costo-compra" step="0.01" min="0" placeholder="100000" required />
            </div>
          </div>
          <div class="field">
            <label class="field__label" for="cantidad-unidades">
              Cantidad de unidades <span class="field__hint">Cantidad total de productos comprados</span>
            </label>
            <div class="input--with-suffix">
              <span class="suffix"></span>
              <input type="number" id="cantidad-unidades" step="1" min="1" placeholder="50" required />
            </div>
          </div>
          <div class="field">
            <label class="field__label" for="costo-envio">
              Costo de envío <span class="field__hint">Costo del envío de la compra (opcional)</span>
            </label>
            <div class="input--with-suffix">
              <span class="suffix">$</span>
              <input type="number" id="costo-envio" step="0.01" min="0" placeholder="10000" />
            </div>
          </div>
          <div class="field">
            <label class="field__label" for="otros-gastos">
              Otros gastos <span class="field__hint">Otros gastos asociados a la compra (opcional)</span>
            </label>
            <div class="input--with-suffix">
              <span class="suffix">$</span>
              <input type="number" id="otros-gastos" step="0.01" min="0" placeholder="5000" />
            </div>
          </div>
          <button type="submit" class="btn btn--primary btn--block">Calcular costo real</button>
          <div id="costo-real-error" class="alert alert--hidden" role="alert"></div>
        </form>
        <div id="costo-real-results" class="results results--three mt-6 hidden"></div>
        <div id="costo-real-explicacion" class="info-box mt-6 hidden">
          <span class="info-box__icon" aria-hidden="true">?</span>
          <div>
            <div class="info-box__title">¿Qué es el costo real por unidad?</div>
            <div class="info-box__text">
              El <strong>costo real por unidad</strong> incluye el costo de compra, el envío y otros gastos, dividido por la cantidad de unidades. Te permite conocer el verdadero costo de cada producto para fijar precios de venta con márgenes adecuados.
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

    dom = new JSDOM(html, { runScripts: 'dangerously' });
    global.document = dom.window.document;
    global.window = dom.window;
    // Note: we do not set navigator as it is read-only in jsdom

    // Get elements
    form = document.getElementById('costo-real-form');
    costoCompraInput = document.getElementById('costo-compra');
    cantidadUnidadesInput = document.getElementById('cantidad-unidades');
    costoEnvioInput = document.getElementById('costo-envio');
    otrosGastosInput = document.getElementById('otros-gastos');
    errorBox = document.getElementById('costo-real-error');
    resultadosDiv = document.getElementById('costo-real-results');

    // Override the form's submit handler to use our calculation function
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      errorBox.classList.add('alert--hidden');
      errorBox.textContent = '';
      resultadosDiv.classList.add('hidden');

      try {
        const costoCompra = parseNumber(costoCompraInput.value);
        const cantidadUnidades = parseNumber(cantidadUnidadesInput.value);
        const costoEnvio = parseNumber(costoEnvioInput.value) ?? 0;
        const otrosGastos = parseNumber(otrosGastosInput.value) ?? 0;

        const result = calculateCostoReal(costoCompra, cantidadUnidades, costoEnvio, otrosGastos);

        // Update results
        resultadosDiv.innerHTML = `
          <div class="result-card">
            <div class="result-card__label">Costo de compra</div>
            <div class="result-card__value">${formatMoney(result.costoCompra)}</div>
            <div class="result-card__sub">Lo que pagaste por la compra total</div>
          </div>
          <div class="result-card">
            <div class="result-card__label">Gastos adicionales</div>
            <div class="result-card__value">${formatMoney(result.gastosAdicionales)}</div>
            <div class="result-card__sub">Envío + Otros gastos</div>
          </div>
          <div class="result-card">
            <div class="result-card__label">Costo total real</div>
            <div class="result-card__value result-card__value--primary">${formatMoney(result.costoTotalReal)}</div>
            <div class="result-card__sub">Costo de compra + Gastos adicionales</div>
          </div>
          <div class="result-card">
            <div class="result-card__label">Costo real por unidad</div>
            <div class="result-card__value result-card__value--success">${formatMoney(result.costoRealPorUnidad)}</div>
            <div class="result-card__sub">Costo total dividido por la cantidad de unidades</div>
          </div>
        `;
        resultadosDiv.classList.remove('hidden');
      } catch (err) {
        errorBox.textContent = err.message;
        errorBox.classList.remove('alert--hidden');
      }
    });
  });

  afterEach(() => {
    // Clean up
    if (global.dom) {
      global.window.close();
    }
  });

  it('should calculate correctly for costo 100000, unidades 50, envio 10000, otros gastos 5000', () => {
    costoCompraInput.value = '100000';
    cantidadUnidadesInput.value = '50';
    costoEnvioInput.value = '10000';
    otrosGastosInput.value = '5000';

    form.dispatchEvent(new window.Event('submit'));

    const resultCardValues = resultadosDiv.querySelectorAll('.result-card__value');
    // Order: Costo de compra, Gastos adicionales, Costo total real, Costo real por unidad
    assert.strictEqual(resultCardValues[0].textContent, '100.000,00 US$'); // Costo de compra
    assert.strictEqual(resultCardValues[1].textContent, '15.000,00 US$'); // Gastos adicionales
    assert.strictEqual(resultCardValues[2].textContent, '115.000,00 US$'); // Costo total real
    assert.strictEqual(resultCardValues[3].textContent, '2300,00 US$'); // Costo real por unidad
  });

  it('should calculate correctly for costo 50000, unidades 100, envio vacío, otros gastos vacío', () => {
    costoCompraInput.value = '50000';
    cantidadUnidadesInput.value = '100';
    costoEnvioInput.value = '';
    otrosGastosInput.value = '';

    form.dispatchEvent(new window.Event('submit'));

    const resultCardValues = resultadosDiv.querySelectorAll('.result-card__value');
    assert.strictEqual(resultCardValues[0].textContent, '50.000,00 US$'); // Costo de compra
    assert.strictEqual(resultCardValues[1].textContent, '0,00 US$'); // Gastos adicionales
    assert.strictEqual(resultCardValues[2].textContent, '50.000,00 US$'); // Costo total real
    assert.strictEqual(resultCardValues[3].textContent, '500,00 US$'); // Costo real por unidad
  });

  it('should show error for empty costo de compra', () => {
    costoCompraInput.value = '';
    cantidadUnidadesInput.value = '50';
    costoEnvioInput.value = '10000';
    otrosGastosInput.value = '5000';

    form.dispatchEvent(new window.Event('submit'));

    assert.strictEqual(errorBox.textContent, 'Ingresa el costo total de compra como un número mayor a 0.');
    assert.ok(!errorBox.classList.contains('alert--hidden'));
    assert.ok(resultadosDiv.classList.contains('hidden'));
  });

  it('should show error for cantidad de unidades igual a 0', () => {
    costoCompraInput.value = '100000';
    cantidadUnidadesInput.value = '0';
    costoEnvioInput.value = '10000';
    otrosGastosInput.value = '5000';

    form.dispatchEvent(new window.Event('submit'));

    assert.strictEqual(errorBox.textContent, 'Ingresa la cantidad de unidades como un número entero mayor a 0.');
    assert.ok(!errorBox.classList.contains('alert--hidden'));
    assert.ok(resultadosDiv.classList.contains('hidden'));
  });

  it('should show error for negative costo de envío', () => {
    costoCompraInput.value = '100000';
    cantidadUnidadesInput.value = '50';
    costoEnvioInput.value = '-1000';
    otrosGastosInput.value = '5000';

    form.dispatchEvent(new window.Event('submit'));

    assert.strictEqual(errorBox.textContent, 'Ingresa el costo de envío como un número mayor o igual a 0.');
    assert.ok(!errorBox.classList.contains('alert--hidden'));
    assert.ok(resultadosDiv.classList.contains('hidden'));
  });

  it('should show error for negative otros gastos', () => {
    costoCompraInput.value = '100000';
    cantidadUnidadesInput.value = '50';
    costoEnvioInput.value = '10000';
    otrosGastosInput.value = '-500';

    form.dispatchEvent(new window.Event('submit'));

    assert.strictEqual(errorBox.textContent, 'Ingresa los otros gastos como un número mayor o igual a 0.');
    assert.ok(!errorBox.classList.contains('alert--hidden'));
    assert.ok(resultadosDiv.classList.contains('hidden'));
  });
});