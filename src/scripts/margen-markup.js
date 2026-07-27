// Calculadora de Margen y Markup.
// Tiene dos modos seleccionables desde pestañas:
//   1) "Analizar precio": a partir de un costo y un precio de venta dados,
//      calcula ganancia, margen (sobre el precio), markup (sobre el costo)
//      y multiplicador de precio.
//   2) "Calcular precio": a partir del costo y un objetivo de rentabilidad
//      (margen o markup deseado), calcula el precio de venta recomendado y
//      deriva los mismos indicadores para ese precio.

import { formatMoney, parseNumber, formatPercent, formatNumber } from '../utils/format.js';

// ============================================================
// MODO 1 — Analizar precio
// ============================================================

const formAnalizar = document.getElementById('margen-markup-form');
const resultadosAnalizar = document.getElementById('margen-markup-results');
const explicacionBoxAnalizar = document.getElementById('margen-markup-explicacion');
const errorBoxAnalizar = document.getElementById('margen-markup-error');

if (!formAnalizar || !resultadosAnalizar || !explicacionBoxAnalizar || !errorBoxAnalizar) {
  console.warn('CalculaPro: faltan elementos del DOM para el modo "Analizar precio".');
}

function mostrarErrorAnalizar(msg) {
  errorBoxAnalizar.textContent = msg;
  errorBoxAnalizar.classList.remove('alert--hidden');
  resultadosAnalizar.classList.add('hidden');
  explicacionBoxAnalizar.classList.add('hidden');
}

function calcularAnalizar() {
  errorBoxAnalizar.classList.add('alert--hidden');
  errorBoxAnalizar.textContent = '';
  resultadosAnalizar.classList.add('hidden');
  explicacionBoxAnalizar.classList.add('hidden');

  try {
    const costoProducto = parseNumber(document.getElementById('costo-producto').value);
    const precioVenta = parseNumber(document.getElementById('precio-venta').value);

    // Validaciones
    if (costoProducto === null || costoProducto <= 0) {
      return mostrarErrorAnalizar('Ingresa el costo del producto como un número mayor a 0.');
    }
    if (precioVenta === null || precioVenta <= 0) {
      return mostrarErrorAnalizar('Ingresa el precio de venta como un número mayor a 0.');
    }
    // Nota: si precioVenta < costoProducto se permite el cálculo para
    // visualizar una pérdida (ganancia, margen y markup negativos).

    // Cálculos
    const ganancia = precioVenta - costoProducto;
    const margen = (ganancia / precioVenta) * 100;
    const markup = (ganancia / costoProducto) * 100;
    const multiplicador = precioVenta / costoProducto;

    // Resultados
    resultadosAnalizar.innerHTML = `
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

    explicacionBoxAnalizar.classList.remove('hidden');
    resultadosAnalizar.classList.remove('hidden');
  } catch (err) {
    mostrarErrorAnalizar(err.message);
  }
}

formAnalizar.addEventListener('submit', (e) => {
  e.preventDefault();
  calcularAnalizar();
});

['costo-producto', 'precio-venta'].forEach((id) => {
  const el = document.getElementById(id);
  if (el) {
    el.addEventListener('input', () => {
      if (resultadosAnalizar.children.length > 0) calcularAnalizar();
    });
  }
});

// ============================================================
// MODO 2 — Calcular precio
// ============================================================

const formCalcular = document.getElementById('margen-markup-calcular-form');
const resultadosCalcular = document.getElementById('margen-markup-calcular-results');
const explicacionBoxCalcular = document.getElementById('margen-markup-calcular-explicacion');
const explicacionTextoCalcular = document.getElementById('margen-markup-calcular-explicacion-texto');
const errorBoxCalcular = document.getElementById('margen-markup-calcular-error');
const labelPorcentaje = document.getElementById('label-porcentaje-calcular');
const hintPorcentaje = document.getElementById('hint-porcentaje-calcular');

if (!formCalcular || !resultadosCalcular || !explicacionBoxCalcular || !errorBoxCalcular) {
  console.warn('CalculaPro: faltan elementos del DOM para el modo "Calcular precio".');
}

function mostrarErrorCalcular(msg) {
  errorBoxCalcular.textContent = msg;
  errorBoxCalcular.classList.remove('alert--hidden');
  resultadosCalcular.classList.add('hidden');
  explicacionBoxCalcular.classList.add('hidden');
}

function tipoObjetivoSeleccionado() {
  const checked = document.querySelector('input[name="objetivo"]:checked');
  return checked ? checked.value : 'margen';
}

function sincronizarLabelPorcentaje() {
  const tipo = tipoObjetivoSeleccionado();
  if (tipo === 'markup') {
    if (labelPorcentaje) labelPorcentaje.textContent = 'Markup deseado';
    if (hintPorcentaje) hintPorcentaje.textContent = 'Recargo sobre el costo del producto';
  } else {
    if (labelPorcentaje) labelPorcentaje.textContent = 'Margen deseado';
    if (hintPorcentaje) hintPorcentaje.textContent = 'Ganancia como porcentaje del precio de venta';
  }
}

function calcularCalcular() {
  errorBoxCalcular.classList.add('alert--hidden');
  errorBoxCalcular.textContent = '';
  resultadosCalcular.classList.add('hidden');
  explicacionBoxCalcular.classList.add('hidden');

  try {
    const costoProducto = parseNumber(document.getElementById('costo-calcular').value);
    const gastosAdicionales = parseNumber(document.getElementById('gastos-adicionales-calcular').value) ?? 0;
    const comisionPct = parseNumber(document.getElementById('comision-calcular').value) ?? 0;
    const impuestosPct = parseNumber(document.getElementById('impuestos-calcular').value) ?? 0;
    const porcentaje = parseNumber(document.getElementById('porcentaje-calcular').value);
    const tipo = tipoObjetivoSeleccionado();

    // Validaciones (en orden)
    if (costoProducto === null || costoProducto <= 0) {
      return mostrarErrorCalcular('Ingresa el costo del producto como un número mayor a 0.');
    }
    if (porcentaje === null) {
      return mostrarErrorCalcular('Ingresa un porcentaje objetivo.');
    }
    if (porcentaje < 0) {
      return mostrarErrorCalcular('El porcentaje debe ser mayor o igual a 0.');
    }
    if (tipo === 'margen' && porcentaje >= 100) {
      return mostrarErrorCalcular('El margen deseado debe ser menor al 100%.');
    }
    if (comisionPct < 0 || impuestosPct < 0) {
      return mostrarErrorCalcular('Los porcentajes de comisión e impuestos deben ser mayores o iguales a 0.');
    }
    // Combinación imposible: en margen, la suma de los 3 no puede llegar a 100%.
    // En markup, la comisión + impuestos no puede llegar a 100% (el denominador
    // común es 1 - comision - impuestos).
    if (tipo === 'margen' && (comisionPct + impuestosPct + porcentaje) >= 100) {
      return mostrarErrorCalcular('La combinación de margen, comisión e impuestos no permite calcular un precio válido.');
    }
    if (tipo === 'markup' && (comisionPct + impuestosPct) >= 100) {
      return mostrarErrorCalcular('La combinación de margen, comisión e impuestos no permite calcular un precio válido.');
    }

    // Cálculo del precio de venta según el objetivo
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

    // Sanity: evitar Infinity / NaN en la salida.
    if (!Number.isFinite(precioVenta)) {
      return mostrarErrorCalcular('No se pudo calcular el precio con esos valores.');
    }

    // Indicadores derivados
    const comisionMonto = precioVenta * comision;
    const impuestosMonto = precioVenta * impuestos;
    const gananciaNeta = precioVenta - costoTotal - comisionMonto - impuestosMonto;
    const margenReal = precioVenta > 0 ? (gananciaNeta / precioVenta) * 100 : 0;
    const markupReal = costoTotal > 0 ? (gananciaNeta / costoTotal) * 100 : 0;
    const multiplicador = costoTotal > 0 ? precioVenta / costoTotal : 0;

    // Resultados: tarjeta destacada + 7 tarjetas estándar
    resultadosCalcular.innerHTML = `
      <div class="result-card" style="grid-column: 1 / -1;">
        <div class="result-card__label">Precio de venta recomendado</div>
        <div class="result-card__value result-card__value--primary" style="font-size: 2.4rem;">${formatMoney(precioVenta)}</div>
        <div class="result-card__sub">Calculado a partir de tu objetivo de rentabilidad</div>
      </div>
      <div class="result-card">
        <div class="result-card__label">Ganancia neta</div>
        <div class="result-card__value result-card__value--success">${formatMoney(gananciaNeta)}</div>
        <div class="result-card__sub">Después de costos, comisión e impuestos</div>
      </div>
      <div class="result-card">
        <div class="result-card__label">Margen real</div>
        <div class="result-card__value">${formatPercent(margenReal)}</div>
        <div class="result-card__sub">Ganancia neta como % del precio de venta</div>
      </div>
      <div class="result-card">
        <div class="result-card__label">Markup real</div>
        <div class="result-card__value">${formatPercent(markupReal)}</div>
        <div class="result-card__sub">Ganancia neta como % del costo total</div>
      </div>
      <div class="result-card">
        <div class="result-card__label">Multiplicador de precio</div>
        <div class="result-card__value">${formatNumber(multiplicador, 2)}x</div>
        <div class="result-card__sub">Cuántas veces el precio de venta supera el costo total</div>
      </div>
      <div class="result-card">
        <div class="result-card__label">Costo total</div>
        <div class="result-card__value">${formatMoney(costoTotal)}</div>
        <div class="result-card__sub">Costo del producto + gastos adicionales</div>
      </div>
      <div class="result-card">
        <div class="result-card__label">Comisión estimada</div>
        <div class="result-card__value">${formatMoney(comisionMonto)}</div>
        <div class="result-card__sub">${formatPercent(comisionPct, 1)} del precio de venta</div>
      </div>
      <div class="result-card">
        <div class="result-card__label">Impuestos estimados</div>
        <div class="result-card__value">${formatMoney(impuestosMonto)}</div>
        <div class="result-card__sub">${formatPercent(impuestosPct, 1)} del precio de venta</div>
      </div>
    `;

    // Texto contextual de la info-box
    const pctTexto = formatPercent(porcentaje, 0).replace('.0%', '%');
    let mensaje;
    if (tipo === 'margen') {
      mensaje = `Para obtener un margen neto del ${pctTexto}, considerando tus costos adicionales, comisiones e impuestos, deberías vender este producto a ${formatMoney(precioVenta)}.`;
    } else {
      mensaje = `Aplicando un markup del ${pctTexto} sobre tu costo total, considerando comisiones e impuestos, el precio de venta recomendado es ${formatMoney(precioVenta)}.`;
    }
    if (explicacionTextoCalcular) explicacionTextoCalcular.textContent = mensaje;

    explicacionBoxCalcular.classList.remove('hidden');
    resultadosCalcular.classList.remove('hidden');
  } catch (err) {
    mostrarErrorCalcular(err.message);
  }
}

formCalcular.addEventListener('submit', (e) => {
  e.preventDefault();
  calcularCalcular();
});

// Cambio de objetivo: actualiza label/hint y, si ya hay resultados, recalcula
document.querySelectorAll('input[name="objetivo"]').forEach((input) => {
  input.addEventListener('change', () => {
    sincronizarLabelPorcentaje();
    if (resultadosCalcular && resultadosCalcular.children.length > 0) {
      calcularCalcular();
    }
  });
});

// Live recalc en inputs del modo Calcular (mismo patrón que el modo Analizar)
['costo-calcular', 'gastos-adicionales-calcular', 'comision-calcular', 'impuestos-calcular', 'porcentaje-calcular'].forEach((id) => {
  const el = document.getElementById(id);
  if (el) {
    el.addEventListener('input', () => {
      if (resultadosCalcular && resultadosCalcular.children.length > 0) calcularCalcular();
    });
  }
});

// ============================================================
// Cambio de pestaña entre modos
// ============================================================

const tabAnalizar = document.getElementById('tab-analizar');
const tabCalcular = document.getElementById('tab-calcular');
const panelAnalizar = document.querySelector('[data-panel="analizar"]');
const panelCalcular = document.querySelector('[data-panel="calcular"]');

function limpiarModoAnalizar() {
  formAnalizar.reset();
  resultadosAnalizar.innerHTML = '';
  resultadosAnalizar.classList.add('hidden');
  explicacionBoxAnalizar.classList.add('hidden');
  errorBoxAnalizar.textContent = '';
  errorBoxAnalizar.classList.add('alert--hidden');
}

function limpiarModoCalcular() {
  formCalcular.reset();
  resultadosCalcular.innerHTML = '';
  resultadosCalcular.classList.add('hidden');
  explicacionBoxCalcular.classList.add('hidden');
  if (explicacionTextoCalcular) explicacionTextoCalcular.textContent = '';
  errorBoxCalcular.textContent = '';
  errorBoxCalcular.classList.add('alert--hidden');
  // Restaurar el objetivo por defecto a "margen" y el label asociado.
  const margenRadio = document.getElementById('objetivo-margen');
  if (margenRadio) margenRadio.checked = true;
  sincronizarLabelPorcentaje();
}

function activarModo(modo) {
  if (modo === 'calcular') {
    tabCalcular.classList.add('tab--active');
    tabCalcular.setAttribute('aria-selected', 'true');
    tabAnalizar.classList.remove('tab--active');
    tabAnalizar.setAttribute('aria-selected', 'false');
    panelCalcular.classList.remove('hidden');
    panelAnalizar.classList.add('hidden');
    limpiarModoAnalizar();
  } else {
    tabAnalizar.classList.add('tab--active');
    tabAnalizar.setAttribute('aria-selected', 'true');
    tabCalcular.classList.remove('tab--active');
    tabCalcular.setAttribute('aria-selected', 'false');
    panelAnalizar.classList.remove('hidden');
    panelCalcular.classList.add('hidden');
    limpiarModoCalcular();
  }
}

if (tabAnalizar) tabAnalizar.addEventListener('click', () => activarModo('analizar'));
if (tabCalcular) tabCalcular.addEventListener('click', () => activarModo('calcular'));

// Estado inicial: sincronizar el label del modo Calcular por si el HTML
// no coincide con el radio marcado por defecto.
sincronizarLabelPorcentaje();
