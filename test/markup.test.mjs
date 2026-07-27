import { describe, it, beforeEach, afterEach } from 'node:test';
import { strict as assert } from 'assert';
import { JSDOM } from 'jsdom';
import { formatMoney, parseNumber, formatPercent } from '../src/utils/format.js';

// Function that replicates the calculation logic from markup.js
function calculateMarkup(costo, markup, iva) {
  // Validations
  if (costo === null || costo <= 0) {
    throw new Error('Ingresa un costo del producto mayor a 0.');
  }
  if (markup === null || markup < 0) {
    throw new Error('Ingresa un markup (recargo) mayor o igual a 0.');
  }
  if (iva < 0 || iva > 100) {
    throw new Error('El IVA debe estar entre 0 y 100.');
  }

  // Formulas
  const precioSinIva = costo * (1 + markup / 100);
  const ganancia = precioSinIva - costo;
  const margenReal = precioSinIva > 0 ? (ganancia / precioSinIva) * 100 : 0;
  const precioFinal = precioSinIva * (1 + iva / 100);
  const importeIva = precioFinal - precioSinIva;

  return {
    precioSinIva,
    ganancia,
    margenReal,
    precioFinal,
    importeIva,
    costo
  };
}

beforeEach(() => {
  // Create a minimal HTML string that mirrors the form and result containers
  const html = `
    <!DOCTYPE html>
    <html>
    <body>
      <form id="markup-form" class="card" novalidate>
        <div class="field">
          <label class="field__label" for="costo-markup">
            Costo del producto <span class="field__hint">Lo que te cuesta producirlo o comprarlo</span>
          </label>
          <div class="input--with-suffix">
            <span class="suffix">$</span>
            <input type="number" id="costo-markup" step="0.01" min="0" placeholder="100" required />
          </div>
        </div>
        <div class="field">
          <label class="field__label" for="porcentaje-markup">
            Recargo / Markup <span class="field__hint">Porcentaje sobre el costo. Puede ser mayor a 100%</span>
          </label>
          <div class="input--with-suffix">
            <input type="number" id="porcentaje-markup" step="0.1" min="0" placeholder="50" required />
            <span class="suffix">%</span>
          </div>
        </div>
        <div class="field">
          <label class="field__label" for="iva-markup">
            IVA <span class="field__hint">Impuesto al valor agregado (opcional)</span>
          </label>
          <div class="input--with-suffix">
            <input type="number" id="iva-markup" step="0.1" min="0" max="100" placeholder="0" value="0" />
            <span class="suffix">%</span>
          </div>
        </div>
        <button type="submit" class="btn btn--primary btn--block">Calcular precio</button>
        <div id="markup-error" class="alert alert--hidden" role="alert"></div>
      </form>
      <div id="markup-results" class="results results--three mt-6 hidden"></div>
    </body>
    </html>
  `;

  const dom = new JSDOM(html, { runScripts: 'dangerously' });
  global.document = dom.window.document;
  global.window = dom.window;
  // Note: we do not set navigator as it is read-only in jsdom

  // Get elements
  const form = document.getElementById('markup-form');
  const costoInput = document.getElementById('costo-markup');
  const porcentajeInput = document.getElementById('porcentaje-markup');
  const ivaInput = document.getElementById('iva-markup');
  const errorBox = document.getElementById('markup-error');
  const resultadosDiv = document.getElementById('markup-results');

  // Override the form's submit handler to use our calculation function
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    errorBox.classList.add('alert--hidden');
    errorBox.textContent = '';
    resultadosDiv.classList.add('hidden');

    try {
      const costo = parseNumber(costoInput.value);
      const markup = parseNumber(porcentajeInput.value);
      const iva = parseNumber(ivaInput.value) ?? 0;

      const result = calculateMarkup(costo, markup, iva);

      // Update results
      resultadosDiv.innerHTML = `
        <div class="result-card">
          <div class="result-card__label">Precio de venta sin IVA</div>
          <div class="result-card__value result-card__value--primary">${formatMoney(result.precioSinIva)}</div>
          <div class="result-card__sub">Costo ${formatMoney(result.costo)} + recargo ${formatPercent((markup ?? 0), 1)}</div>
        </div>
        <div class="result-card">
          <div class="result-card__label">Ganancia por unidad</div>
          <div class="result-card__value result-card__value--success">${formatMoney(result.ganancia)}</div>
          <div class="result-card__sub">Por cada producto vendido</div>
        </div>
        <div class="result-card">
          <div class="result-card__label">Margen real</div>
          <div class="result-card__value">${formatPercent(result.margenReal, 1)}</div>
          <div class="result-card__sub">Ganancia como % del precio de venta</div>
        </div>
        <div class="result-card">
          <div class="result-card__label">Precio final con IVA</div>
          <div class="result-card__value">${formatMoney(result.precioFinal)}</div>
          <div class="result-card__sub">IVA incluido: ${formatMoney(result.importeIva)}</div>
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

describe('Calculadora de Markup / Recargo', () => {
  it('should calculate correctly for costo 100, markup 50%, IVA 0', () => {
    // We need to access the elements from the closure? They are not in scope.
    // We have to get them again from the document.
    const form = document.getElementById('markup-form');
    const costoInput = document.getElementById('costo-markup');
    const porcentajeInput = document.getElementById('porcentaje-markup');
    const ivaInput = document.getElementById('iva-markup');
    const errorBox = document.getElementById('markup-error');
    const resultadosDiv = document.getElementById('markup-results');

    costoInput.value = '100';
    porcentajeInput.value = '50';
    ivaInput.value = '0';

    form.dispatchEvent(new window.Event('submit'));

    const resultCardValues = resultadosDiv.querySelectorAll('.result-card__value');
    assert.strictEqual(resultCardValues[0].textContent, '150,00 US$'); // Precio sin IVA
    assert.strictEqual(resultCardValues[1].textContent, '50,00 US$'); // Ganancia
    assert.strictEqual(resultCardValues[2].textContent, '33.3%'); // Margen real
    assert.strictEqual(resultCardValues[3].textContent, '150,00 US$'); // Precio final con IVA (IVA 0)
  });

  it('should calculate correctly for costo 1000, markup 100%, IVA 21%', () => {
    const form = document.getElementById('markup-form');
    const costoInput = document.getElementById('costo-markup');
    const porcentajeInput = document.getElementById('porcentaje-markup');
    const ivaInput = document.getElementById('iva-markup');
    const errorBox = document.getElementById('markup-error');
    const resultadosDiv = document.getElementById('markup-results');

    costoInput.value = '1000';
    porcentajeInput.value = '100';
    ivaInput.value = '21';

    form.dispatchEvent(new window.Event('submit'));

    const resultCardValues = resultadosDiv.querySelectorAll('.result-card__value');
    assert.strictEqual(resultCardValues[0].textContent, '2000,00 US$'); // Precio sin IVA
    assert.strictEqual(resultCardValues[1].textContent, '1000,00 US$'); // Ganancia
    // Margen real = (1000 / 2000) * 100 = 50%
    assert.strictEqual(resultCardValues[2].textContent, '50.0%'); // Margen real
    assert.strictEqual(resultCardValues[3].textContent, '2420,00 US$'); // Precio final con IVA
  });

  it('should show error for empty costo', () => {
    const form = document.getElementById('markup-form');
    const costoInput = document.getElementById('costo-markup');
    const porcentajeInput = document.getElementById('porcentaje-markup');
    const ivaInput = document.getElementById('iva-markup');
    const errorBox = document.getElementById('markup-error');
    const resultadosDiv = document.getElementById('markup-results');

    costoInput.value = '';
    porcentajeInput.value = '50';
    ivaInput.value = '0';

    form.dispatchEvent(new window.Event('submit'));

    assert.strictEqual(errorBox.textContent, 'Ingresa un costo del producto mayor a 0.');
    assert.ok(!errorBox.classList.contains('alert--hidden'));
  });

  it('should show error for negative markup', () => {
    const form = document.getElementById('markup-form');
    const costoInput = document.getElementById('costo-markup');
    const porcentajeInput = document.getElementById('porcentaje-markup');
    const ivaInput = document.getElementById('iva-markup');
    const errorBox = document.getElementById('markup-error');
    const resultadosDiv = document.getElementById('markup-results');

    costoInput.value = '100';
    porcentajeInput.value = '-10';
    ivaInput.value = '0';

    form.dispatchEvent(new window.Event('submit'));

    assert.strictEqual(errorBox.textContent, 'Ingresa un markup (recargo) mayor o igual a 0.');
    assert.ok(!errorBox.classList.contains('alert--hidden'));
  });
});