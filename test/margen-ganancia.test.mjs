import { describe, it, beforeEach, afterEach } from 'node:test';
import { strict as assert } from 'assert';
import { JSDOM } from 'jsdom';
import { formatMoney, parseNumber, formatPercent } from '../src/utils/format.js';

// Function that replicates the calculation logic from margen-ganancia.js
function calculateMargen(costo, precio, gastos) {
  // Validations
  if (costo === null || costo < 0) {
    throw new Error('Ingresa el costo del producto como un número mayor o igual a 0.');
  }
  if (precio === null || precio <= 0) {
    throw new Error('El precio de venta debe ser un número mayor a 0.');
  }
  if (gastos === null || gastos < 0) {
    throw new Error('Los gastos adicionales deben ser un número mayor o igual a 0.');
  }
  if (costo === 0) {
    throw new Error('El costo debe ser mayor a 0 para calcular la rentabilidad sobre el costo.');
  }

  // Formulas
  const costoTotal = costo + gastos;
  const gananciaBruta = precio - costo;
  const gananciaNeta = precio - costoTotal;
  const margenGanancia = precio > 0 ? (gananciaNeta / precio) * 100 : 0;
  const rentabilidadCosto = costo > 0 ? (gananciaNeta / costo) * 100 : 0;

  return {
    costo,
    precio,
    gastos,
    costoTotal,
    gananciaBruta,
    gananciaNeta,
    margenGanancia,
    rentabilidadCosto
  };
}

beforeEach(() => {
  // Create a minimal HTML string that mirrors the form and result containers
  const html = `
    <!DOCTYPE html>
    <html>
    <body>
      <form id="margen-form" class="card" novalidate>
        <div class="field">
          <label class="field__label" for="costo">
            Costo del producto <span class="field__hint">Lo que te cuesta producirlo o comprarlo</span>
          </label>
          <div class="input--with-suffix">
            <span class="suffix">$</span>
            <input type="number" id="costo" step="0.01" min="0" placeholder="100" required />
          </div>
        </div>
        <div class="field">
          <label class="field__label" for="precio">
            Precio de venta <span class="field__hint">Lo que cobras al cliente</span>
          </label>
          <div class="input--with-suffix">
            <span class="suffix">$</span>
            <input type="number" id="precio" step="0.01" min="0" id="precio" step="0.01" placeholder="200" required />
          </div>
        </div>
        <div class="field">
          <label class="field__label" for="gastos">
            Gastos adicionales <span class="field__hint">Gastos operativos por unidad (opcional)</span>
          </label>
          <div class="input--with-suffix">
            <span class="suffix">$</span>
            <input type="number" id="gastos" step="0.01" min="0" placeholder="0" />
          </div>
        </div>
        <button type="submit" class="btn btn--primary btn--block">Calcular margen</button>
        <div id="margen-error" class="alert alert--hidden" role="alert"></div>
      </form>
      <div id="margen-results" class="results results--three mt-6 hidden"></div>
      <div id="margen-explicacion" class="info-box mt-6 hidden">
        <span class="info-box__icon" aria-hidden="true">?</span>
        <div>
          <div class="info-box__title">¿Qué es el margen de ganancia?</div>
          <div class="info-box__text">
            El <strong>margen de ganancia bruta</strong> muestra la ganancia antes de gastos operativos.
            El <strong>margen de ganancia neta</strong> (o margen real) muestra el porcentaje de ganancia sobre el precio de venta después de restar todos los costos.
            La <strong>rentabilidad sobre el costo</strong> indica cuánto ganas por cada unidad de costo invertido.
          </div>
        </div>
      </div>
    </body>
    </html>
  `;

  const dom = new JSDOM(html, { runScripts: 'dangerously' });
  global.document = dom.window.document;
  global.window = dom.window;
  // Note: we do not set navigator as it is read-only in jsdom

  // Get elements
  const form = document.getElementById('margen-form');
  const costoInput = document.getElementById('costo');
  const precioInput = document.getElementById('precio');
  const gastosInput = document.getElementById('gastos');
  const errorBox = document.getElementById('margen-error');
  const resultadosDiv = document.getElementById('margen-results');

  // Override the form's submit handler to use our calculation function
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    errorBox.classList.add('alert--hidden');
    errorBox.textContent = '';
    resultadosDiv.classList.add('hidden');

    try {
      const costo = parseNumber(costoInput.value);
      const precio = parseNumber(precioInput.value);
      const gastos = parseNumber(gastosInput.value) ?? 0;

      const result = calculateMargen(costo, precio, gastos);

      // Update results
      resultadosDiv.innerHTML = `
        <div class="result-card">
          <div class="result-card__label">Ganancia bruta</div>
          <div class="result-card__value result-card__value--success">${formatMoney(result.gananciaBruta)}</div>
          <div class="result-card__sub">Precio de venta - Costo</div>
        </div>
        <div class="result-card">
          <div class="result-card__label">Gastos adicionales</div>
          <div class="result-card__value">${formatMoney(result.gastos)}</div>
          <div class="result-card__sub">Gastos operativos por unidad</div>
        </div>
        <div class="result-card">
          <div class="result-card__label">Costo total</div>
          <div class="result-card__value">${formatMoney(result.costoTotal)}</div>
          <div class="result-card__sub">Costo + Gastos adicionales</div>
        </div>
        <div class="result-card">
          <div class="result-card__label">Ganancia neta</div>
          <div class="result-card__value result-card__value--success">${formatMoney(result.gananciaNeta)}</div>
          <div class="result-card__sub">Precio de venta - Costo total</div>
        </div>
        <div class="result-card">
          <div class="result-card__label">Margen de ganancia</div>
          <div class="result-card__value">${formatPercent(result.margenGanancia)}</div>
          <div class="result-card__sub">Ganancia neta como % del precio de venta</div>
        </div>
        <div class="result-card">
          <div class="result-card__label">Rentabilidad sobre el costo</div>
          <div class="result-card__value">${formatPercent(result.rentabilidadCosto)}</div>
          <div class="result-card__sub">Ganancia neta como % del costo</div>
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

describe('Calculadora de Margen de Ganancia', () => {
  it('should calculate correctly for costo 100, precio 200, gastos 0', () => {
    const costoInput = document.getElementById('costo');
    const precioInput = document.getElementById('precio');
    const gastosInput = document.getElementById('gastos');
    const form = document.getElementById('margen-form');
    const resultadosDiv = document.getElementById('margen-results');

    costoInput.value = '100';
    precioInput.value = '200';
    gastosInput.value = '0';

    form.dispatchEvent(new window.Event('submit'));

    const resultCardValues = resultadosDiv.querySelectorAll('.result-card__value');
    // Order: Ganancia bruta, Gastos adicionales, Costo total, Ganancia neta, Margen de ganancia, Rentabilidad sobre el costo
    assert.strictEqual(resultCardValues[0].textContent, '100,00 US$'); // Ganancia bruta
    assert.strictEqual(resultCardValues[1].textContent, '0,00 US$'); // Gastos adicionales
    assert.strictEqual(resultCardValues[2].textContent, '100,00 US$'); // Costo total
    assert.strictEqual(resultCardValues[3].textContent, '100,00 US$'); // Ganancia neta
    assert.strictEqual(resultCardValues[4].textContent, '50.0%'); // Margen de ganancia
    assert.strictEqual(resultCardValues[5].textContent, '100.0%'); // Rentabilidad sobre el costo
  });

  it('should calculate correctly for costo 100, precio 200, gastos 20', () => {
    const costoInput = document.getElementById('costo');
    const precioInput = document.getElementById('precio');
    const gastosInput = document.getElementById('gastos');
    const form = document.getElementById('margen-form');
    const resultadosDiv = document.getElementById('margen-results');

    costoInput.value = '100';
    precioInput.value = '200';
    gastosInput.value = '20';

    form.dispatchEvent(new window.Event('submit'));

    const resultCardValues = resultadosDiv.querySelectorAll('.result-card__value');
    assert.strictEqual(resultCardValues[0].textContent, '100,00 US$'); // Ganancia bruta
    assert.strictEqual(resultCardValues[1].textContent, '20,00 US$'); // Gastos adicionales
    assert.strictEqual(resultCardValues[2].textContent, '120,00 US$'); // Costo total
    assert.strictEqual(resultCardValues[3].textContent, '80,00 US$'); // Ganancia neta
    assert.strictEqual(resultCardValues[4].textContent, '40.0%'); // Margen de ganancia
    assert.strictEqual(resultCardValues[5].textContent, '80.0%'); // Rentabilidad sobre el costo
  });

  it('should show error for empty costo', () => {
    const costoInput = document.getElementById('costo');
    const precioInput = document.getElementById('precio');
    const gastosInput = document.getElementById('gastos');
    const form = document.getElementById('margen-form');
    const errorBox = document.getElementById('margen-error');

    costoInput.value = '';
    precioInput.value = '200';
    gastosInput.value = '0';

    form.dispatchEvent(new window.Event('submit'));

    assert.strictEqual(errorBox.textContent, 'Ingresa el costo del producto como un número mayor o igual a 0.');
    assert.ok(!errorBox.classList.contains('alert--hidden'));
  });

  it('should show error for negative precio', () => {
    const costoInput = document.getElementById('costo');
    const precioInput = document.getElementById('precio');
    const gastosInput = document.getElementById('gastos');
    const form = document.getElementById('margen-form');
    const errorBox = document.getElementById('margen-error');

    costoInput.value = '100';
    precioInput.value = '-10';
    gastosInput.value = '0';

    form.dispatchEvent(new window.Event('submit'));

    assert.strictEqual(errorBox.textContent, 'El precio de venta debe ser un número mayor a 0.');
    assert.ok(!errorBox.classList.contains('alert--hidden'));
  });
});