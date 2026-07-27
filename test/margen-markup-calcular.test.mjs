import { describe, it, beforeEach, afterEach } from 'node:test';
import { strict as assert } from 'assert';
import { JSDOM } from 'jsdom';
import { formatMoney, parseNumber, formatPercent, formatNumber } from '../src/utils/format.js';

beforeEach(() => {
  // HTML mínimo que replica la sección del modo "Calcular precio"
  // de la calculadora de Margen y Markup, con los 5 inputs.
  const html = `
    <!DOCTYPE html>
    <html>
    <body>
      <form id="margen-markup-form" class="card" novalidate>
        <input type="number" id="costo-producto" />
        <input type="number" id="precio-venta" />
        <button type="submit">Calcular</button>
        <div id="margen-markup-error" class="alert alert--hidden" role="alert"></div>
      </form>
      <div id="margen-markup-results" class="hidden"></div>
      <div id="margen-markup-explicacion" class="hidden"></div>

      <form id="margen-markup-calcular-form" class="card" novalidate>
        <input type="number" id="costo-calcular" step="0.01" min="0" placeholder="30000" required />
        <input type="number" id="gastos-adicionales-calcular" step="0.01" min="0" placeholder="0" value="0" />
        <input type="number" id="comision-calcular" step="0.1" min="0" max="99.99" placeholder="0" value="0" />
        <input type="number" id="impuestos-calcular" step="0.1" min="0" max="99.99" placeholder="0" value="0" />
        <label class="radio-option radio-option--active" data-radio>
          <input type="radio" name="objetivo" id="objetivo-margen" value="margen" checked />
          <div class="radio-option__title">Margen deseado</div>
        </label>
        <label class="radio-option" data-radio>
          <input type="radio" name="objetivo" id="objetivo-markup" value="markup" />
          <div class="radio-option__title">Markup deseado</div>
        </label>
        <span id="label-porcentaje-calcular">Margen deseado</span>
        <span class="field__hint" id="hint-porcentaje-calcular">Ganancia como porcentaje del precio de venta</span>
        <input type="number" id="porcentaje-calcular" step="0.01" min="0" max="100" placeholder="40" required />
        <button type="submit">Calcular precio recomendado</button>
        <div id="margen-markup-calcular-error" class="alert alert--hidden" role="alert"></div>
      </form>
      <div id="margen-markup-calcular-results" class="hidden"></div>
      <div id="margen-markup-calcular-explicacion" class="hidden">
        <div class="info-box__text" id="margen-markup-calcular-explicacion-texto"></div>
      </div>
    </body>
    </html>
  `;

  const dom = new JSDOM(html, { runScripts: 'dangerously' });
  global.document = dom.window.document;
  global.window = dom.window;

  // Replicamos también el listener de submit que tiene el script de producción.
  const formCalcular = document.getElementById('margen-markup-calcular-form');
  if (formCalcular) {
    formCalcular.addEventListener('submit', (e) => {
      e.preventDefault();
      calcularCalcular();
    });
  }
});

afterEach(() => {
  if (global.window) {
    global.window.close();
  }
});

// =============================================================================
// Replica de la lógica del modo "Calcular precio" en src/scripts/margen-markup.js
// =============================================================================
function calcularCalcular() {
  const errorBox = document.getElementById('margen-markup-calcular-error');
  const resultadosDiv = document.getElementById('margen-markup-calcular-results');
  const explicacionDiv = document.getElementById('margen-markup-calcular-explicacion');
  const explicacionTexto = document.getElementById('margen-markup-calcular-explicacion-texto');

  errorBox.classList.add('alert--hidden');
  errorBox.textContent = '';
  resultadosDiv.classList.add('hidden');
  explicacionDiv.classList.add('hidden');

  const costoProducto = parseNumber(document.getElementById('costo-calcular').value);
  const gastosAdicionales = parseNumber(document.getElementById('gastos-adicionales-calcular').value) ?? 0;
  const comisionPct = parseNumber(document.getElementById('comision-calcular').value) ?? 0;
  const impuestosPct = parseNumber(document.getElementById('impuestos-calcular').value) ?? 0;
  const porcentaje = parseNumber(document.getElementById('porcentaje-calcular').value);
  const checked = document.querySelector('input[name="objetivo"]:checked');
  const tipo = checked ? checked.value : 'margen';

  // Validaciones
  if (costoProducto === null || costoProducto <= 0) {
    return mostrarError(errorBox, resultadosDiv, explicacionDiv, 'Ingresa el costo del producto como un número mayor a 0.');
  }
  if (porcentaje === null) {
    return mostrarError(errorBox, resultadosDiv, explicacionDiv, 'Ingresa un porcentaje objetivo.');
  }
  if (porcentaje < 0) {
    return mostrarError(errorBox, resultadosDiv, explicacionDiv, 'El porcentaje debe ser mayor o igual a 0.');
  }
  if (tipo === 'margen' && porcentaje >= 100) {
    return mostrarError(errorBox, resultadosDiv, explicacionDiv, 'El margen deseado debe ser menor al 100%.');
  }
  if (comisionPct < 0 || impuestosPct < 0) {
    return mostrarError(errorBox, resultadosDiv, explicacionDiv, 'Los porcentajes de comisión e impuestos deben ser mayores o iguales a 0.');
  }
  if (tipo === 'margen' && (comisionPct + impuestosPct + porcentaje) >= 100) {
    return mostrarError(errorBox, resultadosDiv, explicacionDiv, 'La combinación de margen, comisión e impuestos no permite calcular un precio válido.');
  }
  if (tipo === 'markup' && (comisionPct + impuestosPct) >= 100) {
    return mostrarError(errorBox, resultadosDiv, explicacionDiv, 'La combinación de margen, comisión e impuestos no permite calcular un precio válido.');
  }

  // Cálculo
  const costoTotal = costoProducto + gastosAdicionales;
  const comision = comisionPct / 100;
  const impuestos = impuestosPct / 100;
  const factorComisionImpuestos = 1 - comision - impuestos;

  let precioVenta;
  if (tipo === 'margen') {
    precioVenta = costoTotal / (factorComisionImpuestos - porcentaje / 100);
  } else {
    precioVenta = (costoTotal * (1 + porcentaje / 100)) / factorComisionImpuestos;
  }

  if (!Number.isFinite(precioVenta)) {
    return mostrarError(errorBox, resultadosDiv, explicacionDiv, 'No se pudo calcular el precio con esos valores.');
  }

  // Derivados
  const comisionMonto = precioVenta * comision;
  const impuestosMonto = precioVenta * impuestos;
  const gananciaNeta = precioVenta - costoTotal - comisionMonto - impuestosMonto;
  const margenReal = precioVenta > 0 ? (gananciaNeta / precioVenta) * 100 : 0;
  const markupReal = costoTotal > 0 ? (gananciaNeta / costoTotal) * 100 : 0;
  const multiplicador = costoTotal > 0 ? precioVenta / costoTotal : 0;

  resultadosDiv.innerHTML = `
    <div class="result-card" style="grid-column: 1 / -1;">
      <div class="result-card__label">Precio de venta recomendado</div>
      <div class="result-card__value result-card__value--primary" style="font-size: 2.4rem;">${formatMoney(precioVenta)}</div>
    </div>
    <div class="result-card">
      <div class="result-card__label">Ganancia neta</div>
      <div class="result-card__value result-card__value--success">${formatMoney(gananciaNeta)}</div>
    </div>
    <div class="result-card">
      <div class="result-card__label">Margen real</div>
      <div class="result-card__value">${formatPercent(margenReal)}</div>
    </div>
    <div class="result-card">
      <div class="result-card__label">Markup real</div>
      <div class="result-card__value">${formatPercent(markupReal)}</div>
    </div>
    <div class="result-card">
      <div class="result-card__label">Multiplicador de precio</div>
      <div class="result-card__value">${formatNumber(multiplicador, 2)}x</div>
    </div>
    <div class="result-card">
      <div class="result-card__label">Costo total</div>
      <div class="result-card__value">${formatMoney(costoTotal)}</div>
    </div>
    <div class="result-card">
      <div class="result-card__label">Comisión estimada</div>
      <div class="result-card__value">${formatMoney(comisionMonto)}</div>
    </div>
    <div class="result-card">
      <div class="result-card__label">Impuestos estimados</div>
      <div class="result-card__value">${formatMoney(impuestosMonto)}</div>
    </div>
  `;

  const pctTexto = formatPercent(porcentaje, 0).replace('.0%', '%');
  let mensaje;
  if (tipo === 'margen') {
    mensaje = `Para obtener un margen neto del ${pctTexto}, considerando tus costos adicionales, comisiones e impuestos, deberías vender este producto a ${formatMoney(precioVenta)}.`;
  } else {
    mensaje = `Aplicando un markup del ${pctTexto} sobre tu costo total, considerando comisiones e impuestos, el precio de venta recomendado es ${formatMoney(precioVenta)}.`;
  }
  if (explicacionTexto) explicacionTexto.textContent = mensaje;

  explicacionDiv.classList.remove('hidden');
  resultadosDiv.classList.remove('hidden');

  return { precioVenta, gananciaNeta, margenReal, markupReal, multiplicador, costoTotal, comisionMonto, impuestosMonto, mensaje };
}

function mostrarError(errorBox, resultadosDiv, explicacionDiv, msg) {
  errorBox.textContent = msg;
  errorBox.classList.remove('alert--hidden');
  resultadosDiv.classList.add('hidden');
  explicacionDiv.classList.add('hidden');
}

// Helper: parsea el texto de formatMoney (formato es-AR/USD) → número
function parseMoney(txt) {
  const cleaned = txt.replace(/[^\d.,-]/g, '').trim();
  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');
  let normalized;
  if (lastComma === -1 && lastDot === -1) {
    normalized = cleaned;
  } else if (lastComma > lastDot) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else {
    normalized = cleaned.replace(/,/g, '');
  }
  return Number(normalized);
}

// Helper: verifica las 8 tarjetas de resultado en orden
function assertResultado(resultadosDiv, esperado) {
  const cards = resultadosDiv.querySelectorAll('.result-card');
  assert.strictEqual(cards.length, 8, 'debe haber 8 tarjetas (1 destacada + 7 derivadas)');

  const values = resultadosDiv.querySelectorAll('.result-card__value');
  // 0: Precio recomendado (destacada)
  // 1: Ganancia neta
  // 2: Margen real
  // 3: Markup real
  // 4: Multiplicador
  // 5: Costo total
  // 6: Comisión estimada
  // 7: Impuestos estimados

  // Verificación textual con formatMoney / formatPercent / formatNumber
  assert.strictEqual(values[0].textContent, formatMoney(esperado.precioVenta));
  assert.strictEqual(values[1].textContent, formatMoney(esperado.gananciaNeta));
  assert.strictEqual(values[2].textContent, formatPercent(esperado.margenReal));
  assert.strictEqual(values[3].textContent, formatPercent(esperado.markupReal));
  assert.strictEqual(values[4].textContent, formatNumber(esperado.multiplicador, 2) + 'x');
  assert.strictEqual(values[5].textContent, formatMoney(esperado.costoTotal));
  assert.strictEqual(values[6].textContent, formatMoney(esperado.comisionMonto));
  assert.strictEqual(values[7].textContent, formatMoney(esperado.impuestosMonto));

  // Verificación numérica con tolerancia (parseando el texto)
  const precioNum = parseMoney(values[0].textContent);
  const gananciaNum = parseMoney(values[1].textContent);
  const costoNum = parseMoney(values[5].textContent);
  const comisionNum = parseMoney(values[6].textContent);
  const impuestosNum = parseMoney(values[7].textContent);

  assert.ok(Math.abs(precioNum - esperado.precioVenta) < 0.01);
  assert.ok(Math.abs(gananciaNum - esperado.gananciaNeta) < 0.01);
  assert.ok(Math.abs(costoNum - esperado.costoTotal) < 0.01);
  assert.ok(Math.abs(comisionNum - esperado.comisionMonto) < 0.01);
  assert.ok(Math.abs(impuestosNum - esperado.impuestosMonto) < 0.01);
}

describe('Calculadora de Margen y Markup — Modo Calcular precio (con gastos, comisión, impuestos)', () => {
  it('TEST 1 — Margen sin extras: costo 30000, margen 40% → precio 50000', () => {
    document.getElementById('costo-calcular').value = '30000';
    document.getElementById('porcentaje-calcular').value = '40';
    document.getElementById('margen-markup-calcular-form').dispatchEvent(new window.Event('submit'));

    const r = document.getElementById('margen-markup-calcular-results');
    // costoTotal = 30000, comision=0, impuestos=0
    // precioVenta = 30000 / (1 - 0 - 0 - 0.4) = 30000 / 0.6 = 50000
    // comisionMonto = 0, impuestosMonto = 0
    // gananciaNeta = 50000 - 30000 - 0 - 0 = 20000
    // margenReal = 20000/50000 * 100 = 40
    // markupReal = 20000/30000 * 100 = 66.666...
    // multiplicador = 50000/30000 = 1.666...
    assertResultado(r, {
      precioVenta: 50000,
      gananciaNeta: 20000,
      margenReal: 40,
      markupReal: 20000 / 30000 * 100,
      multiplicador: 50000 / 30000,
      costoTotal: 30000,
      comisionMonto: 0,
      impuestosMonto: 0,
    });
  });

  it('TEST 2 — Margen con gastos: costo 30000, gastos 5000, margen 40% → precio 58333.33', () => {
    document.getElementById('costo-calcular').value = '30000';
    document.getElementById('gastos-adicionales-calcular').value = '5000';
    document.getElementById('porcentaje-calcular').value = '40';
    document.getElementById('margen-markup-calcular-form').dispatchEvent(new window.Event('submit'));

    const r = document.getElementById('margen-markup-calcular-results');
    // costoTotal = 35000
    // precioVenta = 35000 / 0.6 = 58333.333...
    // comisionMonto = 0, impuestosMonto = 0
    // gananciaNeta = 58333.33 - 35000 = 23333.33
    // margenReal = 23333.33/58333.33 * 100 = 40
    // markupReal = 23333.33/35000 * 100 = 66.666...
    // multiplicador = 58333.33/35000 = 1.6666...
    const precioEsperado = 35000 / 0.6;
    assertResultado(r, {
      precioVenta: precioEsperado,
      gananciaNeta: precioEsperado - 35000,
      margenReal: 40,
      markupReal: (precioEsperado - 35000) / 35000 * 100,
      multiplicador: precioEsperado / 35000,
      costoTotal: 35000,
      comisionMonto: 0,
      impuestosMonto: 0,
    });
  });

  it('TEST 3 — Margen con comisión: costo 30000, comisión 10%, margen 40% → precio 60000', () => {
    document.getElementById('costo-calcular').value = '30000';
    document.getElementById('comision-calcular').value = '10';
    document.getElementById('porcentaje-calcular').value = '40';
    document.getElementById('margen-markup-calcular-form').dispatchEvent(new window.Event('submit'));

    const r = document.getElementById('margen-markup-calcular-results');
    // costoTotal = 30000
    // factor = 1 - 0.1 - 0 = 0.9
    // precioVenta = 30000 / (0.9 - 0.4) = 30000 / 0.5 = 60000
    // comisionMonto = 60000 * 0.1 = 6000
    // impuestosMonto = 0
    // gananciaNeta = 60000 - 30000 - 6000 - 0 = 24000
    // margenReal = 24000/60000 * 100 = 40
    // markupReal = 24000/30000 * 100 = 80
    // multiplicador = 60000/30000 = 2
    assertResultado(r, {
      precioVenta: 60000,
      gananciaNeta: 24000,
      margenReal: 40,
      markupReal: 80,
      multiplicador: 2,
      costoTotal: 30000,
      comisionMonto: 6000,
      impuestosMonto: 0,
    });
  });

  it('TEST 4 — Margen con impuestos: costo 30000, impuestos 21%, margen 40% → precio 76923.08', () => {
    document.getElementById('costo-calcular').value = '30000';
    document.getElementById('impuestos-calcular').value = '21';
    document.getElementById('porcentaje-calcular').value = '40';
    document.getElementById('margen-markup-calcular-form').dispatchEvent(new window.Event('submit'));

    const r = document.getElementById('margen-markup-calcular-results');
    // factor = 1 - 0 - 0.21 = 0.79
    // precioVenta = 30000 / (0.79 - 0.4) = 30000 / 0.39 = 76923.0769...
    // comisionMonto = 0
    // impuestosMonto = 76923.08 * 0.21 = 16153.85
    // gananciaNeta = 76923.08 - 30000 - 0 - 16153.85 = 30769.23
    // margenReal = 30769.23/76923.08 * 100 = 40
    // markupReal = 30769.23/30000 * 100 = 102.564...
    // multiplicador = 76923.08/30000 = 2.5641...
    const precioEsperado = 30000 / 0.39;
    assertResultado(r, {
      precioVenta: precioEsperado,
      gananciaNeta: precioEsperado - 30000 - precioEsperado * 0.21,
      margenReal: 40,
      markupReal: (precioEsperado - 30000 - precioEsperado * 0.21) / 30000 * 100,
      multiplicador: precioEsperado / 30000,
      costoTotal: 30000,
      comisionMonto: 0,
      impuestosMonto: precioEsperado * 0.21,
    });
  });

  it('TEST 5 — Margen con comisión + impuestos: costo 30000, comision 10%, impuestos 21%, margen 40% → precio 103448.28', () => {
    document.getElementById('costo-calcular').value = '30000';
    document.getElementById('comision-calcular').value = '10';
    document.getElementById('impuestos-calcular').value = '21';
    document.getElementById('porcentaje-calcular').value = '40';
    document.getElementById('margen-markup-calcular-form').dispatchEvent(new window.Event('submit'));

    const r = document.getElementById('margen-markup-calcular-results');
    // factor = 1 - 0.1 - 0.21 = 0.69
    // precioVenta = 30000 / (0.69 - 0.4) = 30000 / 0.29 = 103448.275862...
    // comisionMonto = 103448.28 * 0.1 = 10344.83
    // impuestosMonto = 103448.28 * 0.21 = 21724.14
    // gananciaNeta = 103448.28 - 30000 - 10344.83 - 21724.14 = 41379.31
    // margenReal = 41379.31/103448.28 * 100 = 40
    // markupReal = 41379.31/30000 * 100 = 137.931...
    // multiplicador = 103448.28/30000 = 3.4483...
    const precioEsperado = 30000 / 0.29;
    assertResultado(r, {
      precioVenta: precioEsperado,
      gananciaNeta: precioEsperado - 30000 - precioEsperado * 0.1 - precioEsperado * 0.21,
      margenReal: 40,
      markupReal: (precioEsperado - 30000 - precioEsperado * 0.1 - precioEsperado * 0.21) / 30000 * 100,
      multiplicador: precioEsperado / 30000,
      costoTotal: 30000,
      comisionMonto: precioEsperado * 0.1,
      impuestosMonto: precioEsperado * 0.21,
    });
  });

  it('TEST 6 — Markup con todo: costo 30000, gastos 5000, comision 10%, impuestos 21%, markup 60% → precio 81159.42', () => {
    document.getElementById('costo-calcular').value = '30000';
    document.getElementById('gastos-adicionales-calcular').value = '5000';
    document.getElementById('comision-calcular').value = '10';
    document.getElementById('impuestos-calcular').value = '21';
    document.getElementById('porcentaje-calcular').value = '60';
    document.getElementById('objetivo-markup').checked = true;
    document.getElementById('margen-markup-calcular-form').dispatchEvent(new window.Event('submit'));

    const r = document.getElementById('margen-markup-calcular-results');
    // costoTotal = 35000
    // factor = 1 - 0.1 - 0.21 = 0.69
    // precioVenta = (35000 * 1.6) / 0.69 = 56000 / 0.69 = 81159.420...
    // comisionMonto = 81159.42 * 0.1 = 8115.94
    // impuestosMonto = 81159.42 * 0.21 = 17043.48
    // gananciaNeta = 81159.42 - 35000 - 8115.94 - 17043.48 = 21000
    // margenReal = 21000/81159.42 * 100 = 25.877...
    // markupReal = 21000/35000 * 100 = 60
    // multiplicador = 81159.42/35000 = 2.3188...
    const precioEsperado = (35000 * 1.6) / 0.69;
    assertResultado(r, {
      precioVenta: precioEsperado,
      gananciaNeta: precioEsperado - 35000 - precioEsperado * 0.1 - precioEsperado * 0.21,
      margenReal: (precioEsperado - 35000 - precioEsperado * 0.1 - precioEsperado * 0.21) / precioEsperado * 100,
      markupReal: 60,
      multiplicador: precioEsperado / 35000,
      costoTotal: 35000,
      comisionMonto: precioEsperado * 0.1,
      impuestosMonto: precioEsperado * 0.21,
    });
  });

  it('TEST 7 — Gastos adicionales vacíos: tratado como 0', () => {
    document.getElementById('costo-calcular').value = '30000';
    document.getElementById('gastos-adicionales-calcular').value = '';
    document.getElementById('porcentaje-calcular').value = '40';
    document.getElementById('margen-markup-calcular-form').dispatchEvent(new window.Event('submit'));

    const r = document.getElementById('margen-markup-calcular-results');
    // Sin gastos, sin comisión, sin impuestos → precio 50000
    assertResultado(r, {
      precioVenta: 50000,
      gananciaNeta: 20000,
      margenReal: 40,
      markupReal: 20000 / 30000 * 100,
      multiplicador: 50000 / 30000,
      costoTotal: 30000,
      comisionMonto: 0,
      impuestosMonto: 0,
    });
  });

  it('TEST 8 — Comisión vacía: tratada como 0', () => {
    document.getElementById('costo-calcular').value = '30000';
    document.getElementById('comision-calcular').value = '';
    document.getElementById('porcentaje-calcular').value = '40';
    document.getElementById('margen-markup-calcular-form').dispatchEvent(new window.Event('submit'));

    const r = document.getElementById('margen-markup-calcular-results');
    assertResultado(r, {
      precioVenta: 50000,
      gananciaNeta: 20000,
      margenReal: 40,
      markupReal: 20000 / 30000 * 100,
      multiplicador: 50000 / 30000,
      costoTotal: 30000,
      comisionMonto: 0,
      impuestosMonto: 0,
    });
  });

  it('TEST 9 — Impuestos vacíos: tratados como 0', () => {
    document.getElementById('costo-calcular').value = '30000';
    document.getElementById('impuestos-calcular').value = '';
    document.getElementById('porcentaje-calcular').value = '40';
    document.getElementById('margen-markup-calcular-form').dispatchEvent(new window.Event('submit'));

    const r = document.getElementById('margen-markup-calcular-results');
    assertResultado(r, {
      precioVenta: 50000,
      gananciaNeta: 20000,
      margenReal: 40,
      markupReal: 20000 / 30000 * 100,
      multiplicador: 50000 / 30000,
      costoTotal: 30000,
      comisionMonto: 0,
      impuestosMonto: 0,
    });
  });

  it('TEST 10 — Margen = 100%: error', () => {
    document.getElementById('costo-calcular').value = '30000';
    document.getElementById('porcentaje-calcular').value = '100';
    document.getElementById('margen-markup-calcular-form').dispatchEvent(new window.Event('submit'));

    const errorBox = document.getElementById('margen-markup-calcular-error');
    const r = document.getElementById('margen-markup-calcular-results');
    const explicacion = document.getElementById('margen-markup-calcular-explicacion');

    assert.strictEqual(errorBox.textContent, 'El margen deseado debe ser menor al 100%.');
    assert.ok(!errorBox.classList.contains('alert--hidden'));
    assert.ok(r.classList.contains('hidden'));
    assert.ok(explicacion.classList.contains('hidden'));
  });

  it('TEST 11 — Porcentaje objetivo negativo: error', () => {
    document.getElementById('costo-calcular').value = '30000';
    document.getElementById('porcentaje-calcular').value = '-5';
    document.getElementById('margen-markup-calcular-form').dispatchEvent(new window.Event('submit'));

    const errorBox = document.getElementById('margen-markup-calcular-error');
    const r = document.getElementById('margen-markup-calcular-results');

    assert.strictEqual(errorBox.textContent, 'El porcentaje debe ser mayor o igual a 0.');
    assert.ok(!errorBox.classList.contains('alert--hidden'));
    assert.ok(r.classList.contains('hidden'));
  });

  it('TEST 12 — Comisión negativa: error', () => {
    document.getElementById('costo-calcular').value = '30000';
    document.getElementById('comision-calcular').value = '-10';
    document.getElementById('porcentaje-calcular').value = '40';
    document.getElementById('margen-markup-calcular-form').dispatchEvent(new window.Event('submit'));

    const errorBox = document.getElementById('margen-markup-calcular-error');
    const r = document.getElementById('margen-markup-calcular-results');

    assert.strictEqual(errorBox.textContent, 'Los porcentajes de comisión e impuestos deben ser mayores o iguales a 0.');
    assert.ok(!errorBox.classList.contains('alert--hidden'));
    assert.ok(r.classList.contains('hidden'));
  });

  it('TEST 13 — Impuestos negativos: error', () => {
    document.getElementById('costo-calcular').value = '30000';
    document.getElementById('impuestos-calcular').value = '-5';
    document.getElementById('porcentaje-calcular').value = '40';
    document.getElementById('margen-markup-calcular-form').dispatchEvent(new window.Event('submit'));

    const errorBox = document.getElementById('margen-markup-calcular-error');
    const r = document.getElementById('margen-markup-calcular-results');

    assert.strictEqual(errorBox.textContent, 'Los porcentajes de comisión e impuestos deben ser mayores o iguales a 0.');
    assert.ok(!errorBox.classList.contains('alert--hidden'));
    assert.ok(r.classList.contains('hidden'));
  });

  it('TEST 14 — Combinación imposible en margen (margen 50% + comisión 30% + impuestos 30% = 110%): error', () => {
    document.getElementById('costo-calcular').value = '30000';
    document.getElementById('comision-calcular').value = '30';
    document.getElementById('impuestos-calcular').value = '30';
    document.getElementById('porcentaje-calcular').value = '50';
    document.getElementById('margen-markup-calcular-form').dispatchEvent(new window.Event('submit'));

    const errorBox = document.getElementById('margen-markup-calcular-error');
    const r = document.getElementById('margen-markup-calcular-results');

    assert.strictEqual(errorBox.textContent, 'La combinación de margen, comisión e impuestos no permite calcular un precio válido.');
    assert.ok(!errorBox.classList.contains('alert--hidden'));
    assert.ok(r.classList.contains('hidden'));
  });

  it('TEST 15 — Combinación imposible en markup (comisión 99.99% + impuestos 0.01% = 100%): error', () => {
    // En modo markup, la validación es comision+impuestos >= 100 (el denominador
    // común a la fórmula es 1 - comision - impuestos, independiente del markup).
    document.getElementById('costo-calcular').value = '30000';
    document.getElementById('comision-calcular').value = '99.99';
    document.getElementById('impuestos-calcular').value = '0.01';
    document.getElementById('porcentaje-calcular').value = '50';
    document.getElementById('objetivo-markup').checked = true;
    document.getElementById('margen-markup-calcular-form').dispatchEvent(new window.Event('submit'));

    const errorBox = document.getElementById('margen-markup-calcular-error');
    const r = document.getElementById('margen-markup-calcular-results');

    assert.strictEqual(errorBox.textContent, 'La combinación de margen, comisión e impuestos no permite calcular un precio válido.');
    assert.ok(!errorBox.classList.contains('alert--hidden'));
    assert.ok(r.classList.contains('hidden'));
  });
});
