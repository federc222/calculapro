import { describe, it, beforeEach, afterEach } from 'node:test';
import { strict as assert } from 'assert';
import { JSDOM } from 'jsdom';
import { formatMoney, parseNumber, formatPercent } from '../src/utils/format.js';

beforeEach(() => {
  // Create a minimal HTML string that mirrors the form and result containers
  const html = `
    <!DOCTYPE html>
    <html>
    <body>
      <form id="descuentos-form" class="card" novalidate>
        <div class="field">
          <label class="field__label" for="precio-original">
            Precio original <span class="field__hint">Precio antes de aplicar el descuento</span>
          </label>
          <div class="input--with-suffix">
            <span class="suffix">$</span>
            <input type="number" id="precio-original" step="0.01" min="0" placeholder="1000" required />
          </div>
        </div>
        <div class="field">
          <label class="field__label" for="descuento">
            Descuento <span class="field__hint">Porcentaje de descuento a aplicar (0% - 99,99%)</span>
          </label>
          <div class="input--with-suffix">
            <input type="number" id="descuento" step="0.1" min="0" max="99.99" placeholder="20" required />
            <span class="suffix">%</span>
          </div>
        </div>
        <div class="field">
          <label class="field__label" for="costo-producto">
            Costo del producto <span class="field__hint">Solo si querés ver ganancia y margen después del descuento (opcional)</span>
          </label>
          <div class="input--with-suffix">
            <span class="suffix">$</span>
            <input type="number" id="costo-producto" step="0.01" min="0" placeholder="0" />
          </div>
        </div>
        <button type="submit" class="btn btn--primary btn--block">Calcular descuento</button>
        <div id="descuentos-error" class="alert alert--hidden" role="alert"></div>
      </form>
      <div id="descuentos-results" class="results results--three mt-6 hidden"></div>
      <div id="descuentos-explicacion" class="info-box mt-6 hidden">
        <span class="info-box__icon" aria-hidden="true">?</span>
        <div>
          <div class="info-box__title">¿Qué hace esta calculadora?</div>
          <div class="info-box__text">
            Esta calculadora muestra cuánto ahorra el cliente y cuál es el precio final después de aplicar un descuento.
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
  const form = document.getElementById('descuentos-form');
  const precioOriginalInput = document.getElementById('precio-original');
  const descuentoInput = document.getElementById('descuento');
  const costoProductoInput = document.getElementById('costo-producto');
  const errorBox = document.getElementById('descuentos-error');
  const resultadosDiv = document.getElementById('descuentos-results');
  const explicacionDiv = document.getElementById('descuentos-explicacion');

  // Replicate the calculation logic from descuentos.js
  function calcular() {
    errorBox.classList.add('alert--hidden');
    errorBox.textContent = '';
    resultadosDiv.classList.add('hidden');
    explicacionDiv.classList.add('hidden');

    try {
      const precioOriginal = parseNumber(precioOriginalInput.value);
      const descuento = parseNumber(descuentoInput.value);
      const costoProductoRaw = costoProductoInput.value;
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
        resultadosDiv.innerHTML = `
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
        resultadosDiv.innerHTML = `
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

describe('Calculadora de Descuentos y Precio Final', () => {
  it('TEST 1 — Sin costo del producto: 3 tarjetas principales', () => {
    const precioInput = document.getElementById('precio-original');
    const descuentoInput = document.getElementById('descuento');
    const costoInput = document.getElementById('costo-producto');
    const form = document.getElementById('descuentos-form');
    const resultadosDiv = document.getElementById('descuentos-results');

    precioInput.value = '100000';
    descuentoInput.value = '20';
    costoInput.value = '';

    form.dispatchEvent(new window.Event('submit'));

    const resultCards = resultadosDiv.querySelectorAll('.result-card');
    assert.strictEqual(resultCards.length, 3);

    const values = resultadosDiv.querySelectorAll('.result-card__value');
    // Order: Precio final, Descuento aplicado, Precio original
    assert.strictEqual(values[0].textContent, '80.000,00 US$'); // Precio final
    assert.strictEqual(values[1].textContent, '20.000,00 US$'); // Descuento aplicado
    assert.strictEqual(values[2].textContent, '100.000,00 US$'); // Precio original

    // Verificaciones numéricas
    assert.strictEqual(values[0].textContent, formatMoney(100000 - 100000 * 0.20));
    assert.strictEqual(values[1].textContent, formatMoney(100000 * 0.20));
    assert.strictEqual(values[2].textContent, formatMoney(100000));

    // El panel de resultados debe estar visible
    assert.ok(!resultadosDiv.classList.contains('hidden'));
  });

  it('TEST 2 — Con costo del producto: 6 tarjetas con ganancia y margen', () => {
    const precioInput = document.getElementById('precio-original');
    const descuentoInput = document.getElementById('descuento');
    const costoInput = document.getElementById('costo-producto');
    const form = document.getElementById('descuentos-form');
    const resultadosDiv = document.getElementById('descuentos-results');

    precioInput.value = '100000';
    descuentoInput.value = '20';
    costoInput.value = '50000';

    form.dispatchEvent(new window.Event('submit'));

    const resultCards = resultadosDiv.querySelectorAll('.result-card');
    assert.strictEqual(resultCards.length, 6);

    const values = resultadosDiv.querySelectorAll('.result-card__value');
    // Order: Precio final, Descuento aplicado, Precio original, Costo, Ganancia, Margen
    assert.strictEqual(values[0].textContent, '80.000,00 US$'); // Precio final
    assert.strictEqual(values[1].textContent, '20.000,00 US$'); // Descuento aplicado
    assert.strictEqual(values[2].textContent, '100.000,00 US$'); // Precio original
    assert.strictEqual(values[3].textContent, '50.000,00 US$'); // Costo del producto
    assert.strictEqual(values[4].textContent, '30.000,00 US$'); // Ganancia (80000 - 50000)
    assert.strictEqual(values[5].textContent, '37.5%'); // Margen (30000/80000)*100

    // Verificación numérica directa
    assert.strictEqual(values[4].textContent, formatMoney(80000 - 50000));
    assert.strictEqual(values[5].textContent, formatPercent((30000 / 80000) * 100));

    // El panel de resultados debe estar visible
    assert.ok(!resultadosDiv.classList.contains('hidden'));
  });

  it('TEST 3 — Descuento igual a 0%', () => {
    const precioInput = document.getElementById('precio-original');
    const descuentoInput = document.getElementById('descuento');
    const costoInput = document.getElementById('costo-producto');
    const form = document.getElementById('descuentos-form');
    const resultadosDiv = document.getElementById('descuentos-results');

    precioInput.value = '50000';
    descuentoInput.value = '0';
    costoInput.value = '';

    form.dispatchEvent(new window.Event('submit'));

    const resultCards = resultadosDiv.querySelectorAll('.result-card');
    assert.strictEqual(resultCards.length, 3);

    const values = resultadosDiv.querySelectorAll('.result-card__value');
    assert.strictEqual(values[0].textContent, '50.000,00 US$'); // Precio final
    assert.strictEqual(values[1].textContent, '0,00 US$'); // Descuento aplicado
    assert.strictEqual(values[2].textContent, '50.000,00 US$'); // Precio original

    // Sin cambios
    assert.strictEqual(values[0].textContent, formatMoney(50000));
    assert.strictEqual(values[1].textContent, formatMoney(0));
  });

  it('TEST 4 — Precio original vacío: error', () => {
    const precioInput = document.getElementById('precio-original');
    const descuentoInput = document.getElementById('descuento');
    const costoInput = document.getElementById('costo-producto');
    const form = document.getElementById('descuentos-form');
    const errorBox = document.getElementById('descuentos-error');
    const resultadosDiv = document.getElementById('descuentos-results');

    precioInput.value = '';
    descuentoInput.value = '20';
    costoInput.value = '';

    form.dispatchEvent(new window.Event('submit'));

    assert.strictEqual(errorBox.textContent, 'Ingresa el precio original como un número mayor a 0.');
    assert.ok(!errorBox.classList.contains('alert--hidden'));
    assert.ok(resultadosDiv.classList.contains('hidden'));
    assert.strictEqual(resultadosDiv.children.length, 0);
  });

  it('TEST 5 — Descuento negativo: error', () => {
    const precioInput = document.getElementById('precio-original');
    const descuentoInput = document.getElementById('descuento');
    const costoInput = document.getElementById('costo-producto');
    const form = document.getElementById('descuentos-form');
    const errorBox = document.getElementById('descuentos-error');
    const resultadosDiv = document.getElementById('descuentos-results');

    precioInput.value = '100000';
    descuentoInput.value = '-10';
    costoInput.value = '';

    form.dispatchEvent(new window.Event('submit'));

    assert.strictEqual(errorBox.textContent, 'Ingresa el descuento como un número mayor o igual a 0.');
    assert.ok(!errorBox.classList.contains('alert--hidden'));
    assert.ok(resultadosDiv.classList.contains('hidden'));
  });

  it('TEST 6a — Descuento igual al 100%: error', () => {
    const precioInput = document.getElementById('precio-original');
    const descuentoInput = document.getElementById('descuento');
    const costoInput = document.getElementById('costo-producto');
    const form = document.getElementById('descuentos-form');
    const errorBox = document.getElementById('descuentos-error');
    const resultadosDiv = document.getElementById('descuentos-results');

    precioInput.value = '100000';
    descuentoInput.value = '100';
    costoInput.value = '';

    form.dispatchEvent(new window.Event('submit'));

    assert.strictEqual(errorBox.textContent, 'El descuento debe ser menor que 100.');
    assert.ok(!errorBox.classList.contains('alert--hidden'));
    assert.ok(resultadosDiv.classList.contains('hidden'));
  });

  it('TEST 6b — Descuento superior al 100% (110%): error', () => {
    const precioInput = document.getElementById('precio-original');
    const descuentoInput = document.getElementById('descuento');
    const costoInput = document.getElementById('costo-producto');
    const form = document.getElementById('descuentos-form');
    const errorBox = document.getElementById('descuentos-error');
    const resultadosDiv = document.getElementById('descuentos-results');

    precioInput.value = '100000';
    descuentoInput.value = '110';
    costoInput.value = '';

    form.dispatchEvent(new window.Event('submit'));

    assert.strictEqual(errorBox.textContent, 'El descuento debe ser menor que 100.');
    assert.ok(!errorBox.classList.contains('alert--hidden'));
    assert.ok(resultadosDiv.classList.contains('hidden'));
  });

  it('TEST 7 — Costo del producto mayor al precio original: error', () => {
    // La calculadora valida contra el precio ORIGINAL, no contra el precio final con descuento.
    // Por eso usamos costo = 110000 que SÍ es mayor al precio original (100000).
    const precioInput = document.getElementById('precio-original');
    const descuentoInput = document.getElementById('descuento');
    const costoInput = document.getElementById('costo-producto');
    const form = document.getElementById('descuentos-form');
    const errorBox = document.getElementById('descuentos-error');
    const resultadosDiv = document.getElementById('descuentos-results');

    precioInput.value = '100000';
    descuentoInput.value = '20';
    costoInput.value = '110000';

    form.dispatchEvent(new window.Event('submit'));

    assert.strictEqual(errorBox.textContent, 'El costo del producto no puede ser mayor que el precio original.');
    assert.ok(!errorBox.classList.contains('alert--hidden'));
    assert.ok(resultadosDiv.classList.contains('hidden'));
  });

  it('TEST 8 — Costo del producto negativo: error', () => {
    const precioInput = document.getElementById('precio-original');
    const descuentoInput = document.getElementById('descuento');
    const costoInput = document.getElementById('costo-producto');
    const form = document.getElementById('descuentos-form');
    const errorBox = document.getElementById('descuentos-error');
    const resultadosDiv = document.getElementById('descuentos-results');

    precioInput.value = '100000';
    descuentoInput.value = '20';
    costoInput.value = '-500';

    form.dispatchEvent(new window.Event('submit'));

    assert.strictEqual(errorBox.textContent, 'El costo del producto debe ser un número mayor o igual a 0.');
    assert.ok(!errorBox.classList.contains('alert--hidden'));
    assert.ok(resultadosDiv.classList.contains('hidden'));
  });
});
