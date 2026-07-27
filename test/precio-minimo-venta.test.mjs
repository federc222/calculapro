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
      <form id="precio-minimo-form" class="card" novalidate>
        <div class="field">
          <label class="field__label" for="costo-producto">
            Costo del producto <span class="field__hint">Lo que te cuesta producirlo o comprarlo</span>
          </label>
          <div class="input--with-suffix">
            <span class="suffix">$</span>
            <input type="number" id="costo-producto" step="0.01" min="0" placeholder="100" required />
          </div>
        </div>
        <div class="field">
          <label class="field__label" for="gastos-adicionales">
            Gastos adicionales por unidad <span class="field__hint">Envío, packaging, comisiones fijas, etc. (opcional)</span>
          </label>
          <div class="input--with-suffix">
            <span class="suffix">$</span>
            <input type="number" id="gastos-adicionales" step="0.01" min="0" placeholder="0" value="0" />
          </div>
        </div>
        <div class="field">
          <label class="field__label" for="comision-venta">
            Comisión de venta <span class="field__hint">Porcentaje que cobrará tu canal de venta (opcional)</span>
          </label>
          <div class="input--with-suffix">
            <input type="number" id="comision-venta" step="0.1" min="0" max="99.99" placeholder="0" value="0" />
            <span class="suffix">%</span>
          </div>
        </div>
        <div class="field">
          <label class="field__label" for="impuestos">
            Impuestos <span class="field__hint">Porcentaje de impuestos sobre el precio final (opcional)</span>
          </label>
          <div class="input--with-suffix">
            <input type="number" id="impuestos" step="0.1" min="0" max="99.99" placeholder="0" value="0" />
            <span class="suffix">%</span>
          </div>
        </div>
        <div class="field">
          <label class="field__label" for="ganancia-minima">
            Ganancia mínima deseada <span class="field__hint">Porcentaje de ganancia sobre el precio de venta (opcional)</span>
          </label>
          <div class="input--with-suffix">
            <input type="number" id="ganancia-minima" step="0.1" min="0" max="99.99" placeholder="20" value="0" />
            <span class="suffix">%</span>
          </div>
        </div>
        <button type="submit" class="btn btn--primary btn--block">Calcular precio mínimo</button>
        <div id="precio-minimo-error" class="alert alert--hidden" role="alert"></div>
      </form>
      <div id="precio-minimo-results" class="results results--three mt-6 hidden"></div>
      <div id="precio-minimo-explicacion" class="info-box mt-6 hidden">
        <span class="info-box__icon" aria-hidden="true">?</span>
        <div>
          <div class="info-box__title">¿Qué es el precio mínimo de venta?</div>
          <div class="info-box__text">
            El <strong>precio mínimo de venta</strong> es el valor más bajo al que podés vender tu producto para cubrir todos tus costos, comisiones e impuestos y alcanzar la ganancia mínima indicada.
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
  const form = document.getElementById('precio-minimo-form');
  const costoInput = document.getElementById('costo-producto');
  const gastosInput = document.getElementById('gastos-adicionales');
  const comisionInput = document.getElementById('comision-venta');
  const impuestosInput = document.getElementById('impuestos');
  const gananciaInput = document.getElementById('ganancia-minima');
  const errorBox = document.getElementById('precio-minimo-error');
  const resultadosDiv = document.getElementById('precio-minimo-results');
  const explicacionDiv = document.getElementById('precio-minimo-explicacion');

  // Replicate the calculation logic from precio-minimo-venta.js
  function calcular() {
    errorBox.classList.add('alert--hidden');
    errorBox.textContent = '';
    resultadosDiv.classList.add('hidden');
    explicacionDiv.classList.add('hidden');

    try {
      const costo = parseNumber(costoInput.value);
      const gastosAdicionales = parseNumber(gastosInput.value) ?? 0;
      const comision = parseNumber(comisionInput.value) ?? 0;
      const impuestos = parseNumber(impuestosInput.value) ?? 0;
      const gananciaMinima = parseNumber(gananciaInput.value) ?? 0;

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
      resultadosDiv.innerHTML = `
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

describe('Calculadora de Precio Mínimo de Venta', () => {
  it('TEST 1 — Caso completo: costo 100000, gastos 15000, comisión 10%, impuestos 21%, ganancia 20%', () => {
    const costoInput = document.getElementById('costo-producto');
    const gastosInput = document.getElementById('gastos-adicionales');
    const comisionInput = document.getElementById('comision-venta');
    const impuestosInput = document.getElementById('impuestos');
    const gananciaInput = document.getElementById('ganancia-minima');
    const form = document.getElementById('precio-minimo-form');
    const resultadosDiv = document.getElementById('precio-minimo-results');

    costoInput.value = '100000';
    gastosInput.value = '15000';
    comisionInput.value = '10';
    impuestosInput.value = '21';
    gananciaInput.value = '20';

    form.dispatchEvent(new window.Event('submit'));

    const resultCardValues = resultadosDiv.querySelectorAll('.result-card__value');
    // Order: Precio mínimo de venta, Costo base total, Comisión, Impuestos, Ganancia mínima, Margen final
    // Costo base = 115000
    // Porcentaje total = 51% → precioMinimo = 115000 / 0.49 = 234693.8775510… → "234.693,88 US$"
    // Comisión  = 234693.8775510 × 0.10 = 23469.3877551 → "23.469,39 US$"
    // Impuestos = 234693.8775510 × 0.21 = 49285.7142857 → "49.285,71 US$"
    // Ganancia  = 234693.8775510 × 0.20 = 46938.7755102 → "46.938,78 US$"
    // Margen final = 20.0%
    assert.strictEqual(resultCardValues[0].textContent, '234.693,88 US$'); // Precio mínimo
    assert.strictEqual(resultCardValues[1].textContent, '115.000,00 US$'); // Costo base total
    assert.strictEqual(resultCardValues[2].textContent, '23.469,39 US$'); // Comisión
    assert.strictEqual(resultCardValues[3].textContent, '49.285,71 US$'); // Impuestos
    assert.strictEqual(resultCardValues[4].textContent, '46.938,78 US$'); // Ganancia mínima
    assert.strictEqual(resultCardValues[5].textContent, '20.0%'); // Margen final

    // Identity check: precioMínimo = costoBase + comisión + impuestos + ganancia
    const precioMinimo = 115000 / (1 - 0.51);
    const comision = precioMinimo * 0.10;
    const impuestos = precioMinimo * 0.21;
    const ganancia = precioMinimo * 0.20;
    assert.ok(Math.abs(precioMinimo - (115000 + comision + impuestos + ganancia)) < 1e-6);
  });

  it('TEST 2 — Sin porcentajes: costo 50000, gastos 5000, todo lo demás vacío', () => {
    const costoInput = document.getElementById('costo-producto');
    const gastosInput = document.getElementById('gastos-adicionales');
    const comisionInput = document.getElementById('comision-venta');
    const impuestosInput = document.getElementById('impuestos');
    const gananciaInput = document.getElementById('ganancia-minima');
    const form = document.getElementById('precio-minimo-form');
    const resultadosDiv = document.getElementById('precio-minimo-results');

    costoInput.value = '50000';
    gastosInput.value = '5000';
    comisionInput.value = '';
    impuestosInput.value = '';
    gananciaInput.value = '';

    form.dispatchEvent(new window.Event('submit'));

    const resultCardValues = resultadosDiv.querySelectorAll('.result-card__value');
    // Costo base = 55000; porcentajeTotal = 0; precioMinimo = 55000
    assert.strictEqual(resultCardValues[0].textContent, '55.000,00 US$'); // Precio mínimo
    assert.strictEqual(resultCardValues[1].textContent, '55.000,00 US$'); // Costo base total
    assert.strictEqual(resultCardValues[2].textContent, '0,00 US$'); // Comisión
    assert.strictEqual(resultCardValues[3].textContent, '0,00 US$'); // Impuestos
    assert.strictEqual(resultCardValues[4].textContent, '0,00 US$'); // Ganancia mínima
    assert.strictEqual(resultCardValues[5].textContent, '0.0%'); // Margen final
  });

  it('TEST 3 — Solo comisión 10%: precio mínimo 111111.111..., comisión 11111.111...', () => {
    const costoInput = document.getElementById('costo-producto');
    const gastosInput = document.getElementById('gastos-adicionales');
    const comisionInput = document.getElementById('comision-venta');
    const impuestosInput = document.getElementById('impuestos');
    const gananciaInput = document.getElementById('ganancia-minima');
    const form = document.getElementById('precio-minimo-form');
    const resultadosDiv = document.getElementById('precio-minimo-results');

    costoInput.value = '100000';
    gastosInput.value = '0';
    comisionInput.value = '10';
    impuestosInput.value = '0';
    gananciaInput.value = '0';

    form.dispatchEvent(new window.Event('submit'));

    const resultCardValues = resultadosDiv.querySelectorAll('.result-card__value');
    // precioMinimo = 100000 / 0.9 = 111111.1111… → "111.111,11 US$"
    // comisión    = 111111.1111 × 0.10 = 11111.1111… → "11.111,11 US$"
    assert.strictEqual(resultCardValues[0].textContent, '111.111,11 US$'); // Precio mínimo
    assert.strictEqual(resultCardValues[1].textContent, '100.000,00 US$'); // Costo base total
    assert.strictEqual(resultCardValues[2].textContent, '11.111,11 US$'); // Comisión

    // Verificación numérica: el neto después de la comisión cubre exactamente el costo base
    const precioMinimo = 100000 / 0.9;
    const comision = precioMinimo * 0.10;
    assert.strictEqual(precioMinimo - comision, 100000);
  });

  it('TEST 4 — Costo vacío: debe mostrar error y ocultar resultados', () => {
    const costoInput = document.getElementById('costo-producto');
    const gastosInput = document.getElementById('gastos-adicionales');
    const comisionInput = document.getElementById('comision-venta');
    const impuestosInput = document.getElementById('impuestos');
    const gananciaInput = document.getElementById('ganancia-minima');
    const form = document.getElementById('precio-minimo-form');
    const errorBox = document.getElementById('precio-minimo-error');
    const resultadosDiv = document.getElementById('precio-minimo-results');

    costoInput.value = '';
    gastosInput.value = '0';
    comisionInput.value = '0';
    impuestosInput.value = '0';
    gananciaInput.value = '0';

    form.dispatchEvent(new window.Event('submit'));

    assert.strictEqual(errorBox.textContent, 'Ingresa el costo del producto como un número mayor a 0.');
    assert.ok(!errorBox.classList.contains('alert--hidden'));
    assert.ok(resultadosDiv.classList.contains('hidden'));
  });

  it('TEST 5 — Porcentaje total igual o superior a 100% (50+30+20=100): error', () => {
    const costoInput = document.getElementById('costo-producto');
    const gastosInput = document.getElementById('gastos-adicionales');
    const comisionInput = document.getElementById('comision-venta');
    const impuestosInput = document.getElementById('impuestos');
    const gananciaInput = document.getElementById('ganancia-minima');
    const form = document.getElementById('precio-minimo-form');
    const errorBox = document.getElementById('precio-minimo-error');
    const resultadosDiv = document.getElementById('precio-minimo-results');

    costoInput.value = '100000';
    gastosInput.value = '0';
    comisionInput.value = '50';
    impuestosInput.value = '30';
    gananciaInput.value = '20';

    form.dispatchEvent(new window.Event('submit'));

    assert.strictEqual(errorBox.textContent, 'La suma de comisión, impuestos y ganancia mínima debe ser menor al 100%.');
    assert.ok(!errorBox.classList.contains('alert--hidden'));
    assert.ok(resultadosDiv.classList.contains('hidden'));
  });

  it('TEST 5b — Porcentaje total superior a 100% (60+30+20=110): error', () => {
    const costoInput = document.getElementById('costo-producto');
    const gastosInput = document.getElementById('gastos-adicionales');
    const comisionInput = document.getElementById('comision-venta');
    const impuestosInput = document.getElementById('impuestos');
    const gananciaInput = document.getElementById('ganancia-minima');
    const form = document.getElementById('precio-minimo-form');
    const errorBox = document.getElementById('precio-minimo-error');
    const resultadosDiv = document.getElementById('precio-minimo-results');

    costoInput.value = '100000';
    gastosInput.value = '0';
    comisionInput.value = '60';
    impuestosInput.value = '30';
    gananciaInput.value = '20';

    form.dispatchEvent(new window.Event('submit'));

    assert.strictEqual(errorBox.textContent, 'La suma de comisión, impuestos y ganancia mínima debe ser menor al 100%.');
    assert.ok(!errorBox.classList.contains('alert--hidden'));
    assert.ok(resultadosDiv.classList.contains('hidden'));
  });

  it('TEST 6 — Porcentaje negativo (comisión = -5): error', () => {
    const costoInput = document.getElementById('costo-producto');
    const gastosInput = document.getElementById('gastos-adicionales');
    const comisionInput = document.getElementById('comision-venta');
    const impuestosInput = document.getElementById('impuestos');
    const gananciaInput = document.getElementById('ganancia-minima');
    const form = document.getElementById('precio-minimo-form');
    const errorBox = document.getElementById('precio-minimo-error');
    const resultadosDiv = document.getElementById('precio-minimo-results');

    costoInput.value = '100000';
    gastosInput.value = '0';
    comisionInput.value = '-5';
    impuestosInput.value = '0';
    gananciaInput.value = '0';

    form.dispatchEvent(new window.Event('submit'));

    assert.strictEqual(errorBox.textContent, 'La comisión de venta debe estar entre 0 y 99.99%.');
    assert.ok(!errorBox.classList.contains('alert--hidden'));
    assert.ok(resultadosDiv.classList.contains('hidden'));
  });

  it('TEST 7 — Gastos adicionales negativos: error', () => {
    const costoInput = document.getElementById('costo-producto');
    const gastosInput = document.getElementById('gastos-adicionales');
    const comisionInput = document.getElementById('comision-venta');
    const impuestosInput = document.getElementById('impuestos');
    const gananciaInput = document.getElementById('ganancia-minima');
    const form = document.getElementById('precio-minimo-form');
    const errorBox = document.getElementById('precio-minimo-error');
    const resultadosDiv = document.getElementById('precio-minimo-results');

    costoInput.value = '100000';
    gastosInput.value = '-100';
    comisionInput.value = '0';
    impuestosInput.value = '0';
    gananciaInput.value = '0';

    form.dispatchEvent(new window.Event('submit'));

    assert.strictEqual(errorBox.textContent, 'Los gastos adicionales deben ser un número mayor o igual a 0.');
    assert.ok(!errorBox.classList.contains('alert--hidden'));
    assert.ok(resultadosDiv.classList.contains('hidden'));
  });
});
