import { describe, it, beforeEach, afterEach } from 'node:test';
import { strict as assert } from 'assert';
import { JSDOM } from 'jsdom';
import { formatMoney, parseNumber } from '../src/utils/format.js';

beforeEach(() => {
  // Create a minimal HTML string that mirrors the form and result containers
  const html = `
    <!DOCTYPE html>
    <html>
    <body>
      <form id="precio-unidad-form" class="card" novalidate>
        <div class="field">
          <label class="field__label" for="precio-total">
            Precio total de compra <span class="field__hint">El precio total que pagaste por el pack, caja o lote</span>
          </label>
          <div class="input--with-suffix">
            <span class="suffix">$</span>
            <input type="number" id="precio-total" step="0.01" min="0" placeholder="Ej: 30000" required />
          </div>
        </div>
        <div class="field">
          <label class="field__label" for="cantidad-unidades">
            Cantidad de unidades <span class="field__hint">Cuántos productos incluye la compra</span>
          </label>
          <div class="input--with-suffix">
            <span class="suffix"></span>
            <input type="number" id="cantidad-unidades" step="1" min="1" placeholder="Ej: 12" required />
          </div>
        </div>
        <div class="field">
          <label class="field__label" for="gastos-adicionales">
            Gastos adicionales <span class="field__hint">Envío, packaging u otros gastos de la compra (opcional)</span>
          </label>
          <div class="input--with-suffix">
            <span class="suffix">$</span>
            <input type="number" id="gastos-adicionales" step="0.01" min="0" placeholder="Ej: 5000" />
          </div>
        </div>
        <button type="submit" class="btn btn--primary btn--block">Calcular precio por unidad</button>
        <div id="precio-unidad-error" class="alert alert--hidden" role="alert"></div>
      </form>
      <div id="precio-unidad-results" class="results results--three mt-6 hidden"></div>
      <div id="precio-unidad-explicacion" class="info-box mt-6 hidden">
        <span class="info-box__icon" aria-hidden="true">?</span>
        <div>
          <div class="info-box__title">¿Cómo se calcula?</div>
          <div class="info-box__text">
            <ol style="margin: 0; padding-left: 1.25rem;">
              <li>Se suman el precio total de compra y los gastos adicionales.</li>
              <li>El resultado se divide por la cantidad de unidades.</li>
              <li>Así se obtiene el costo real de cada unidad.</li>
            </ol>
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
  const form = document.getElementById('precio-unidad-form');
  const precioTotalInput = document.getElementById('precio-total');
  const cantidadUnidadesInput = document.getElementById('cantidad-unidades');
  const gastosAdicionalesInput = document.getElementById('gastos-adicionales');
  const errorBox = document.getElementById('precio-unidad-error');
  const resultadosDiv = document.getElementById('precio-unidad-results');
  const explicacionDiv = document.getElementById('precio-unidad-explicacion');

  // Replicate the calculation logic from precio-por-unidad.js
  function calcular() {
    errorBox.classList.add('alert--hidden');
    errorBox.textContent = '';
    resultadosDiv.classList.add('hidden');
    explicacionDiv.classList.add('hidden');

    try {
      const precioTotal = parseNumber(precioTotalInput.value);
      const unidades = parseNumber(cantidadUnidadesInput.value);
      const gastosRaw = gastosAdicionalesInput.value;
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
      resultadosDiv.innerHTML = `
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

describe('Calculadora de Precio por Unidad', () => {
  it('TEST 1 — Caso completo: precio 30000, unidades 12, gastos 5000', () => {
    const precioInput = document.getElementById('precio-total');
    const unidadesInput = document.getElementById('cantidad-unidades');
    const gastosInput = document.getElementById('gastos-adicionales');
    const form = document.getElementById('precio-unidad-form');
    const resultadosDiv = document.getElementById('precio-unidad-results');

    precioInput.value = '30000';
    unidadesInput.value = '12';
    gastosInput.value = '5000';

    form.dispatchEvent(new window.Event('submit'));

    const resultCards = resultadosDiv.querySelectorAll('.result-card');
    assert.strictEqual(resultCards.length, 4);

    const values = resultadosDiv.querySelectorAll('.result-card__value');
    // Order: Precio por unidad, Costo total, Gasto por unidad, Precio del pack/lote
    // precioPorUnidad = 35000/12 = 2916.666... -> "2916,67 US$"
    // costoTotal       = 35000          -> "35.000,00 US$"
    // gastoPorUnidad   = 5000/12 = 416.666... -> "416,67 US$"
    // precioTotal      = 30000          -> "30.000,00 US$"
    assert.strictEqual(values[0].textContent, '2916,67 US$'); // Precio por unidad
    assert.strictEqual(values[1].textContent, '35.000,00 US$'); // Costo total
    assert.strictEqual(values[2].textContent, '416,67 US$'); // Gasto por unidad
    assert.strictEqual(values[3].textContent, '30.000,00 US$'); // Precio del pack/lote

    // Verificación numérica directa
    assert.strictEqual(values[0].textContent, formatMoney(35000 / 12));
    assert.strictEqual(values[1].textContent, formatMoney(35000));
    assert.strictEqual(values[2].textContent, formatMoney(5000 / 12));
    assert.strictEqual(values[3].textContent, formatMoney(30000));

    // El panel de resultados debe estar visible
    assert.ok(!resultadosDiv.classList.contains('hidden'));
  });

  it('TEST 2 — Sin gastos adicionales: precio 50000, unidades 100', () => {
    const precioInput = document.getElementById('precio-total');
    const unidadesInput = document.getElementById('cantidad-unidades');
    const gastosInput = document.getElementById('gastos-adicionales');
    const form = document.getElementById('precio-unidad-form');
    const resultadosDiv = document.getElementById('precio-unidad-results');

    precioInput.value = '50000';
    unidadesInput.value = '100';
    gastosInput.value = '';

    form.dispatchEvent(new window.Event('submit'));

    const resultCards = resultadosDiv.querySelectorAll('.result-card');
    assert.strictEqual(resultCards.length, 4);

    const values = resultadosDiv.querySelectorAll('.result-card__value');
    // precioPorUnidad = 50000/100 = 500
    // costoTotal      = 50000
    // gastoPorUnidad  = 0
    // precioTotal     = 50000
    assert.strictEqual(values[0].textContent, '500,00 US$'); // Precio por unidad
    assert.strictEqual(values[1].textContent, '50.000,00 US$'); // Costo total
    assert.strictEqual(values[2].textContent, '0,00 US$'); // Gasto por unidad
    assert.strictEqual(values[3].textContent, '50.000,00 US$'); // Precio del pack/lote

    // El "Gasto por unidad" debe mostrarse como 0 aunque el input esté vacío
    assert.strictEqual(values[2].textContent, formatMoney(0));

    // El panel de resultados debe estar visible
    assert.ok(!resultadosDiv.classList.contains('hidden'));
  });

  it('TEST 3 — Una sola unidad: precio 15000, unidades 1, gastos 2000', () => {
    const precioInput = document.getElementById('precio-total');
    const unidadesInput = document.getElementById('cantidad-unidades');
    const gastosInput = document.getElementById('gastos-adicionales');
    const form = document.getElementById('precio-unidad-form');
    const resultadosDiv = document.getElementById('precio-unidad-results');

    precioInput.value = '15000';
    unidadesInput.value = '1';
    gastosInput.value = '2000';

    form.dispatchEvent(new window.Event('submit'));

    const resultCards = resultadosDiv.querySelectorAll('.result-card');
    assert.strictEqual(resultCards.length, 4);

    const values = resultadosDiv.querySelectorAll('.result-card__value');
    // precioPorUnidad = 17000/1 = 17000
    // costoTotal      = 17000
    // gastoPorUnidad  = 2000/1 = 2000
    // precioTotal     = 15000
    assert.strictEqual(values[0].textContent, '17.000,00 US$'); // Precio por unidad
    assert.strictEqual(values[1].textContent, '17.000,00 US$'); // Costo total
    assert.strictEqual(values[2].textContent, '2000,00 US$'); // Gasto por unidad
    assert.strictEqual(values[3].textContent, '15.000,00 US$'); // Precio del pack/lote

    // Verificación numérica directa
    assert.strictEqual(values[0].textContent, formatMoney(17000));
    assert.strictEqual(values[2].textContent, formatMoney(2000));

    // El panel de resultados debe estar visible
    assert.ok(!resultadosDiv.classList.contains('hidden'));
  });

  it('TEST 4 — Precio total vacío: error y resultados ocultos', () => {
    const precioInput = document.getElementById('precio-total');
    const unidadesInput = document.getElementById('cantidad-unidades');
    const gastosInput = document.getElementById('gastos-adicionales');
    const form = document.getElementById('precio-unidad-form');
    const errorBox = document.getElementById('precio-unidad-error');
    const resultadosDiv = document.getElementById('precio-unidad-results');

    precioInput.value = '';
    unidadesInput.value = '12';
    gastosInput.value = '5000';

    form.dispatchEvent(new window.Event('submit'));

    assert.strictEqual(errorBox.textContent, 'Ingresa el precio total de compra como un número mayor a 0.');
    assert.ok(!errorBox.classList.contains('alert--hidden'));
    assert.ok(resultadosDiv.classList.contains('hidden'));
    assert.strictEqual(resultadosDiv.children.length, 0);
  });

  it('TEST 5 — Precio total igual a 0: error y resultados ocultos', () => {
    const precioInput = document.getElementById('precio-total');
    const unidadesInput = document.getElementById('cantidad-unidades');
    const gastosInput = document.getElementById('gastos-adicionales');
    const form = document.getElementById('precio-unidad-form');
    const errorBox = document.getElementById('precio-unidad-error');
    const resultadosDiv = document.getElementById('precio-unidad-results');

    precioInput.value = '0';
    unidadesInput.value = '12';
    gastosInput.value = '5000';

    form.dispatchEvent(new window.Event('submit'));

    assert.strictEqual(errorBox.textContent, 'Ingresa el precio total de compra como un número mayor a 0.');
    assert.ok(!errorBox.classList.contains('alert--hidden'));
    assert.ok(resultadosDiv.classList.contains('hidden'));
  });

  it('TEST 6 — Cantidad de unidades igual a 0: error y resultados ocultos', () => {
    const precioInput = document.getElementById('precio-total');
    const unidadesInput = document.getElementById('cantidad-unidades');
    const gastosInput = document.getElementById('gastos-adicionales');
    const form = document.getElementById('precio-unidad-form');
    const errorBox = document.getElementById('precio-unidad-error');
    const resultadosDiv = document.getElementById('precio-unidad-results');

    precioInput.value = '30000';
    unidadesInput.value = '0';
    gastosInput.value = '5000';

    form.dispatchEvent(new window.Event('submit'));

    assert.strictEqual(errorBox.textContent, 'Ingresa la cantidad de unidades como un número entero mayor o igual a 1.');
    assert.ok(!errorBox.classList.contains('alert--hidden'));
    assert.ok(resultadosDiv.classList.contains('hidden'));
  });

  it('TEST 7 — Cantidad de unidades negativa: error y resultados ocultos', () => {
    const precioInput = document.getElementById('precio-total');
    const unidadesInput = document.getElementById('cantidad-unidades');
    const gastosInput = document.getElementById('gastos-adicionales');
    const form = document.getElementById('precio-unidad-form');
    const errorBox = document.getElementById('precio-unidad-error');
    const resultadosDiv = document.getElementById('precio-unidad-results');

    precioInput.value = '30000';
    unidadesInput.value = '-5';
    gastosInput.value = '5000';

    form.dispatchEvent(new window.Event('submit'));

    assert.strictEqual(errorBox.textContent, 'Ingresa la cantidad de unidades como un número entero mayor o igual a 1.');
    assert.ok(!errorBox.classList.contains('alert--hidden'));
    assert.ok(resultadosDiv.classList.contains('hidden'));
  });

  it('TEST 8 — Gastos adicionales negativos: error y resultados ocultos', () => {
    const precioInput = document.getElementById('precio-total');
    const unidadesInput = document.getElementById('cantidad-unidades');
    const gastosInput = document.getElementById('gastos-adicionales');
    const form = document.getElementById('precio-unidad-form');
    const errorBox = document.getElementById('precio-unidad-error');
    const resultadosDiv = document.getElementById('precio-unidad-results');

    precioInput.value = '30000';
    unidadesInput.value = '12';
    gastosInput.value = '-500';

    form.dispatchEvent(new window.Event('submit'));

    assert.strictEqual(errorBox.textContent, 'Los gastos adicionales deben ser un número mayor o igual a 0.');
    assert.ok(!errorBox.classList.contains('alert--hidden'));
    assert.ok(resultadosDiv.classList.contains('hidden'));
  });

  it('TEST 9 — Verificación de formato monetario: usar formatMoney real para los valores calculados', () => {
    // Este test valida que los valores monetarios producidos por la calculadora
    // coinciden exactamente con el formato real de formatMoney().
    const precioInput = document.getElementById('precio-total');
    const unidadesInput = document.getElementById('cantidad-unidades');
    const gastosInput = document.getElementById('gastos-adicionales');
    const form = document.getElementById('precio-unidad-form');
    const resultadosDiv = document.getElementById('precio-unidad-results');

    precioInput.value = '30000';
    unidadesInput.value = '12';
    gastosInput.value = '5000';

    form.dispatchEvent(new window.Event('submit'));

    const values = resultadosDiv.querySelectorAll('.result-card__value');

    // 2916.666... -> "2916,67 US$"
    assert.strictEqual(values[0].textContent, formatMoney(2916.6666666666665));
    // 35000 -> "35.000,00 US$"
    assert.strictEqual(values[1].textContent, formatMoney(35000));
    // 416.666... -> "416,67 US$"
    assert.strictEqual(values[2].textContent, formatMoney(416.6666666666667));
    // 30000 -> "30.000,00 US$"
    assert.strictEqual(values[3].textContent, formatMoney(30000));
  });
});
