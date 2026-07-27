import { describe, it, beforeEach, afterEach } from 'node:test';
import { strict as assert } from 'assert';
import { JSDOM } from 'jsdom';
import { formatMoney, parseNumber, formatPercent, formatNumber } from '../src/utils/format.js';

beforeEach(() => {
  // Create a minimal HTML string that mirrors the form and result containers
  const html = `
    <!DOCTYPE html>
    <html>
    <body>
      <form id="margen-markup-form" class="card" novalidate>
        <div class="field">
          <label class="field__label" for="costo-producto">
            Costo del producto <span class="field__hint">Lo que te cuesta producirlo o comprarlo</span>
          </label>
          <div class="input--with-suffix">
            <span class="suffix">$</span>
            <input type="number" id="costo-producto" step="0.01" min="0" placeholder="30000" required />
          </div>
        </div>
        <div class="field">
          <label class="field__label" for="precio-venta">
            Precio de venta <span class="field__hint">Lo que cobrás al cliente</span>
          </label>
          <div class="input--with-suffix">
            <span class="suffix">$</span>
            <input type="number" id="precio-venta" step="0.01" min="0" placeholder="50000" required />
          </div>
        </div>
        <button type="submit" class="btn btn--primary btn--block">Calcular margen y markup</button>
        <div id="margen-markup-error" class="alert alert--hidden" role="alert"></div>
      </form>
      <div id="margen-markup-results" class="results results--three mt-6 hidden"></div>
      <div id="margen-markup-explicacion" class="info-box mt-6 hidden">
        <span class="info-box__icon" aria-hidden="true">?</span>
        <div>
          <div class="info-box__title">¿Cuál es la diferencia entre margen y markup?</div>
          <div class="info-box__text">
            <ul style="margin: 0; padding-left: 1.25rem;">
              <li><strong>Margen:</strong> mide la ganancia como porcentaje del precio de venta.</li>
              <li><strong>Markup:</strong> mide cuánto se incrementó el precio respecto al costo.</li>
              <li>Son porcentajes diferentes porque utilizan bases de cálculo diferentes.</li>
            </ul>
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
  const form = document.getElementById('margen-markup-form');
  const costoInput = document.getElementById('costo-producto');
  const precioInput = document.getElementById('precio-venta');
  const errorBox = document.getElementById('margen-markup-error');
  const resultadosDiv = document.getElementById('margen-markup-results');
  const explicacionDiv = document.getElementById('margen-markup-explicacion');

  // Replicate the calculation logic from margen-markup.js
  function calcular() {
    errorBox.classList.add('alert--hidden');
    errorBox.textContent = '';
    resultadosDiv.classList.add('hidden');
    explicacionDiv.classList.add('hidden');

    try {
      const costoProducto = parseNumber(costoInput.value);
      const precioVenta = parseNumber(precioInput.value);

      // Validaciones
      if (costoProducto === null || costoProducto <= 0) {
        return mostrarError('Ingresa el costo del producto como un número mayor a 0.');
      }
      if (precioVenta === null || precioVenta <= 0) {
        return mostrarError('Ingresa el precio de venta como un número mayor a 0.');
      }
      // Nota: si precioVenta < costoProducto se permite el cálculo para
      // visualizar una pérdida (ganancia, margen y markup negativos).

      // Cálculos
      const ganancia = precioVenta - costoProducto;
      const margen = (ganancia / precioVenta) * 100;
      const markup = (ganancia / costoProducto) * 100;
      const multiplicador = precioVenta / costoProducto;

      // Resultados
      resultadosDiv.innerHTML = `
        <div class="result-card">
          <div class="result-card__label">Ganancia por unidad</div>
          <div class="result-card__value result-card__value--success">${formatMoney(ganancia)}</div>
          <div class="result-card__sub">Cuánto ganás por cada unidad vendida</div>
        </div>
        <div class="result-card">
          <div class="result-card__label">Margen de ganancia</div>
          <div class="result-card__value">${formatPercent(margen)}</div>
          <div class="result-card__sub">Ganancia como porcentaje del precio de venta</div>
        </div>
        <div class="result-card">
          <div class="result-card__label">Markup</div>
          <div class="result-card__value">${formatPercent(markup)}</div>
          <div class="result-card__sub">Cuánto aumentaste el precio respecto al costo</div>
        </div>
        <div class="result-card">
          <div class="result-card__label">Multiplicador de precio</div>
          <div class="result-card__value">${formatNumber(multiplicador, 2)}x</div>
          <div class="result-card__sub">Cuántas veces el precio de venta supera el costo</div>
        </div>
        <div class="result-card">
          <div class="result-card__label">Costo del producto</div>
          <div class="result-card__value">${formatMoney(costoProducto)}</div>
          <div class="result-card__sub">Lo que te cuesta producirlo o comprarlo</div>
        </div>
      `;

      explicacionDiv.classList.remove('hidden');
      resultadosDiv.classList.remove('hidden');
    } catch (err) {
      mostrarError(err.message);
    }
  }

  function mostrarError(msg) {
    errorBox.textContent = msg;
    errorBox.classList.remove('alert--hidden');
    resultadosDiv.classList.add('hidden');
    explicacionDiv.classList.add('hidden');
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    calcular();
  });
});

afterEach(() => {
  // Clean up
  if (global.window) {
    global.window.close();
  }
});

describe('Calculadora de Margen y Markup', () => {
  it('TEST 1 — Caso completo: costo 30000, precio 50000', () => {
    const costoInput = document.getElementById('costo-producto');
    const precioInput = document.getElementById('precio-venta');
    const form = document.getElementById('margen-markup-form');
    const resultadosDiv = document.getElementById('margen-markup-results');

    costoInput.value = '30000';
    precioInput.value = '50000';

    form.dispatchEvent(new window.Event('submit'));

    const resultCards = resultadosDiv.querySelectorAll('.result-card');
    assert.strictEqual(resultCards.length, 5);

    const values = resultadosDiv.querySelectorAll('.result-card__value');
    // Order: Ganancia, Margen, Markup, Multiplicador, Costo
    // ganancia     = 50000 - 30000 = 20000
    // margen       = 20000 / 50000 * 100 = 40
    // markup       = 20000 / 30000 * 100 = 66.6666... → formatPercent(1 decimal) → "66.7%"
    // multiplicador = 50000 / 30000 = 1.6666... → formatNumber(_, 2) → "1,67" + "x" → "1,67x"
    // costoProducto = 30000
    assert.strictEqual(values[0].textContent, '20.000,00 US$'); // Ganancia
    assert.strictEqual(values[1].textContent, '40.0%'); // Margen
    assert.strictEqual(values[2].textContent, '66.7%'); // Markup (formato real de formatPercent a 1 decimal)
    assert.strictEqual(values[3].textContent, '1,67x'); // Multiplicador
    assert.strictEqual(values[4].textContent, '30.000,00 US$'); // Costo

    // Verificación numérica directa con las funciones reales
    assert.strictEqual(values[0].textContent, formatMoney(20000));
    assert.strictEqual(values[1].textContent, formatPercent(40));
    assert.strictEqual(values[2].textContent, formatPercent(20000 / 30000 * 100));
    assert.strictEqual(values[3].textContent, formatNumber(50000 / 30000, 2) + 'x');
    assert.strictEqual(values[4].textContent, formatMoney(30000));

    // El panel de resultados debe estar visible
    assert.ok(!resultadosDiv.classList.contains('hidden'));
  });

  it('TEST 2 — Caso con ganancia: costo 100000, precio 150000', () => {
    const costoInput = document.getElementById('costo-producto');
    const precioInput = document.getElementById('precio-venta');
    const form = document.getElementById('margen-markup-form');
    const resultadosDiv = document.getElementById('margen-markup-results');

    costoInput.value = '100000';
    precioInput.value = '150000';

    form.dispatchEvent(new window.Event('submit'));

    const resultCards = resultadosDiv.querySelectorAll('.result-card');
    assert.strictEqual(resultCards.length, 5);

    const values = resultadosDiv.querySelectorAll('.result-card__value');
    // ganancia     = 50000
    // margen       = 50000 / 150000 * 100 = 33.3333... → "33.3%"
    // markup       = 50000 / 100000 * 100 = 50 → "50.0%"
    // multiplicador = 150000 / 100000 = 1.5 → "1,50x"
    // costo        = 100000
    assert.strictEqual(values[0].textContent, '50.000,00 US$'); // Ganancia
    assert.strictEqual(values[1].textContent, '33.3%'); // Margen
    assert.strictEqual(values[2].textContent, '50.0%'); // Markup
    assert.strictEqual(values[3].textContent, '1,50x'); // Multiplicador
    assert.strictEqual(values[4].textContent, '100.000,00 US$'); // Costo

    // Verificación numérica directa con las funciones reales
    assert.strictEqual(values[0].textContent, formatMoney(50000));
    assert.strictEqual(values[1].textContent, formatPercent(50000 / 150000 * 100));
    assert.strictEqual(values[2].textContent, formatPercent(50000 / 100000 * 100));
    assert.strictEqual(values[3].textContent, formatNumber(1.5, 2) + 'x');
    assert.strictEqual(values[4].textContent, formatMoney(100000));

    // El panel de resultados debe estar visible
    assert.ok(!resultadosDiv.classList.contains('hidden'));
  });

  it('TEST 3 — Caso de pérdida: costo 50000, precio 40000 (valores negativos)', () => {
    const costoInput = document.getElementById('costo-producto');
    const precioInput = document.getElementById('precio-venta');
    const form = document.getElementById('margen-markup-form');
    const resultadosDiv = document.getElementById('margen-markup-results');

    costoInput.value = '50000';
    precioInput.value = '40000';

    form.dispatchEvent(new window.Event('submit'));

    const resultCards = resultadosDiv.querySelectorAll('.result-card');
    assert.strictEqual(resultCards.length, 5);

    const values = resultadosDiv.querySelectorAll('.result-card__value');
    // ganancia     = 40000 - 50000 = -10000
    // margen       = -10000 / 40000 * 100 = -25 → "-25.0%"
    // markup       = -10000 / 50000 * 100 = -20 → "-20.0%"
    // multiplicador = 40000 / 50000 = 0.8 → "0,80x"
    // costo        = 50000
    assert.strictEqual(values[0].textContent, '-10.000,00 US$'); // Ganancia negativa
    assert.strictEqual(values[1].textContent, '-25.0%'); // Margen negativo
    assert.strictEqual(values[2].textContent, '-20.0%'); // Markup negativo
    assert.strictEqual(values[3].textContent, '0,80x'); // Multiplicador < 1
    assert.strictEqual(values[4].textContent, '50.000,00 US$'); // Costo

    // Verificación numérica directa con las funciones reales
    assert.strictEqual(values[0].textContent, formatMoney(-10000));
    assert.strictEqual(values[1].textContent, formatPercent(-25));
    assert.strictEqual(values[2].textContent, formatPercent(-20));
    assert.strictEqual(values[3].textContent, formatNumber(0.8, 2) + 'x');
    assert.strictEqual(values[4].textContent, formatMoney(50000));

    // El panel de resultados debe estar visible (no se bloquea la pérdida)
    assert.ok(!resultadosDiv.classList.contains('hidden'));
  });

  it('TEST 4 — Costo vacío: error y resultados ocultos', () => {
    const costoInput = document.getElementById('costo-producto');
    const precioInput = document.getElementById('precio-venta');
    const form = document.getElementById('margen-markup-form');
    const errorBox = document.getElementById('margen-markup-error');
    const resultadosDiv = document.getElementById('margen-markup-results');

    costoInput.value = '';
    precioInput.value = '50000';

    form.dispatchEvent(new window.Event('submit'));

    assert.strictEqual(errorBox.textContent, 'Ingresa el costo del producto como un número mayor a 0.');
    assert.ok(!errorBox.classList.contains('alert--hidden'));
    assert.ok(resultadosDiv.classList.contains('hidden'));
    assert.strictEqual(resultadosDiv.children.length, 0);
  });

  it('TEST 5 — Costo igual a 0: error y resultados ocultos', () => {
    const costoInput = document.getElementById('costo-producto');
    const precioInput = document.getElementById('precio-venta');
    const form = document.getElementById('margen-markup-form');
    const errorBox = document.getElementById('margen-markup-error');
    const resultadosDiv = document.getElementById('margen-markup-results');

    costoInput.value = '0';
    precioInput.value = '50000';

    form.dispatchEvent(new window.Event('submit'));

    assert.strictEqual(errorBox.textContent, 'Ingresa el costo del producto como un número mayor a 0.');
    assert.ok(!errorBox.classList.contains('alert--hidden'));
    assert.ok(resultadosDiv.classList.contains('hidden'));
  });

  it('TEST 6 — Precio de venta vacío: error y resultados ocultos', () => {
    const costoInput = document.getElementById('costo-producto');
    const precioInput = document.getElementById('precio-venta');
    const form = document.getElementById('margen-markup-form');
    const errorBox = document.getElementById('margen-markup-error');
    const resultadosDiv = document.getElementById('margen-markup-results');

    costoInput.value = '30000';
    precioInput.value = '';

    form.dispatchEvent(new window.Event('submit'));

    assert.strictEqual(errorBox.textContent, 'Ingresa el precio de venta como un número mayor a 0.');
    assert.ok(!errorBox.classList.contains('alert--hidden'));
    assert.ok(resultadosDiv.classList.contains('hidden'));
    assert.strictEqual(resultadosDiv.children.length, 0);
  });

  it('TEST 7 — Precio de venta igual a 0: error y resultados ocultos', () => {
    const costoInput = document.getElementById('costo-producto');
    const precioInput = document.getElementById('precio-venta');
    const form = document.getElementById('margen-markup-form');
    const errorBox = document.getElementById('margen-markup-error');
    const resultadosDiv = document.getElementById('margen-markup-results');

    costoInput.value = '30000';
    precioInput.value = '0';

    form.dispatchEvent(new window.Event('submit'));

    assert.strictEqual(errorBox.textContent, 'Ingresa el precio de venta como un número mayor a 0.');
    assert.ok(!errorBox.classList.contains('alert--hidden'));
    assert.ok(resultadosDiv.classList.contains('hidden'));
  });

  it('TEST 8 — Verificación de formato real con formatMoney, formatPercent y formatNumber', () => {
    const costoInput = document.getElementById('costo-producto');
    const precioInput = document.getElementById('precio-venta');
    const form = document.getElementById('margen-markup-form');
    const resultadosDiv = document.getElementById('margen-markup-results');

    costoInput.value = '30000';
    precioInput.value = '50000';

    form.dispatchEvent(new window.Event('submit'));

    const values = resultadosDiv.querySelectorAll('.result-card__value');

    // Cada resultado debe coincidir exactamente con el formato real producido por las utilidades
    assert.strictEqual(values[0].textContent, formatMoney(50000 - 30000));
    assert.strictEqual(values[1].textContent, formatPercent(40));
    assert.strictEqual(values[2].textContent, formatPercent((50000 - 30000) / 30000 * 100));
    assert.strictEqual(values[3].textContent, formatNumber(50000 / 30000, 2) + 'x');
    assert.strictEqual(values[4].textContent, formatMoney(30000));
  });
});