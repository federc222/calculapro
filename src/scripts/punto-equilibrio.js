// Calculadora de Punto de Equilibrio.
// Calcula cuántas unidades se necesitan vender para cubrir costos fijos
// a partir del margen de contribución por unidad.

import { formatMoney, parseNumber, formatPercent, formatNumber } from '../utils/format.js';

const form = document.getElementById('punto-form');
const resultados = document.getElementById('punto-results');
const escenariosContainer = document.getElementById('punto-escenarios');
const explicacionBox = document.getElementById('punto-explicacion');
const errorBox = document.getElementById('punto-error');

if (!form || !resultados || !escenariosContainer || !errorBox) {
  console.warn('CalculaPro: faltan elementos del DOM para la calculadora de punto de equilibrio.');
}

/**
 * Calcula la simulación de un escenario.
 */
function simular(unidades, precioVenta, costoVariable, costosFijos) {
  const ingresos = unidades * precioVenta;
  const costosTotales = costosFijos + unidades * costoVariable;
  const resultado = ingresos - costosTotales;
  return { unidades, ingresos, costosTotales, resultado };
}

function calcular() {
  errorBox.classList.add('alert--hidden');
  errorBox.textContent = '';

  const costosFijos = parseNumber(document.getElementById('costos-fijos').value);
  const precioVenta = parseNumber(document.getElementById('precio-unidad').value);
  const costoVariable = parseNumber(document.getElementById('costo-variable').value);

  // Validaciones
  if (costosFijos === null || costosFijos < 0) {
    return mostrarError('Ingresa los costos fijos como un número mayor o igual a 0.');
  }
  if (precioVenta === null || precioVenta <= 0) {
    return mostrarError('El precio de venta debe ser un número mayor a 0.');
  }
  if (costoVariable === null || costoVariable < 0) {
    return mostrarError('El costo variable debe ser un número mayor o igual a 0.');
  }
  if (costoVariable >= precioVenta) {
    return mostrarError('El costo variable debe ser menor que el precio de venta. Si son iguales, cada venta no aporta nada.');
  }

  // Cálculos principales
  const margenContribucion = precioVenta - costoVariable;
  const margenContribucionPct = (margenContribucion / precioVenta) * 100;
  const puntoEquilibrioRaw = costosFijos / margenContribucion;
  const puntoEquilibrioUnidades = Math.ceil(puntoEquilibrioRaw); // redondeo hacia arriba
  const facturacionEquilibrio = puntoEquilibrioUnidades * precioVenta;

  // Resultados principales
  resultados.innerHTML = `
    <div class="result-card">
      <div class="result-card__label">Punto de equilibrio</div>
      <div class="result-card__value result-card__value--primary">${formatNumber(puntoEquilibrioUnidades)} unidades</div>
      <div class="result-card__sub">A partir de aquí empiezas a ganar</div>
    </div>
    <div class="result-card">
      <div class="result-card__label">Facturación mínima</div>
      <div class="result-card__value">${formatMoney(facturacionEquilibrio)}</div>
      <div class="result-card__sub">Ingresos totales para cubrir todo</div>
    </div>
    <div class="result-card">
      <div class="result-card__label">Margen de contribución</div>
      <div class="result-card__value result-card__value--success">${formatMoney(margenContribucion)}</div>
      <div class="result-card__sub">Por unidad vendida</div>
    </div>
    <div class="result-card">
      <div class="result-card__label">Margen de contribución</div>
      <div class="result-card__value">${formatPercent(margenContribucionPct)}</div>
      <div class="result-card__sub">Porcentaje del precio de venta</div>
    </div>
  `;

  // Escenarios: 50%, 100%, 150%
  const escenarios = [
    { factor: 0.5, label: '50% del equilibrio', desc: 'Pérdida probable', tipo: 'peligro' },
    { factor: 1.0, label: '100% del equilibrio', desc: 'Cubres tus costos', tipo: 'neutro' },
    { factor: 1.5, label: '150% del equilibrio', desc: 'Generas ganancias', tipo: 'exito' },
  ];

  const escenariosHTML = escenarios.map((esc) => {
    const unidades = Math.max(0, Math.ceil(puntoEquilibrioUnidades * esc.factor));
    const sim = simular(unidades, precioVenta, costoVariable, costosFijos);

    const fillClass = sim.resultado < 0
      ? 'chart-bar__fill--loss'
      : sim.resultado === 0
        ? 'chart-bar__fill--costs'
        : 'chart-bar__fill--profit';

    const resultadoClass = sim.resultado < 0
      ? 'result-card__value--danger'
      : sim.resultado === 0
        ? ''
        : 'result-card__value--success';

    const resultadoLabel = sim.resultado < 0 ? 'Pérdida' : sim.resultado === 0 ? 'Equilibrio' : 'Ganancia';

    return `
      <div class="escenario">
        <div class="escenario__header">
          <div>
            <div class="escenario__label">${esc.label}</div>
            <div class="escenario__desc">${esc.desc}</div>
          </div>
          <span class="escenario__badge escenario__badge--${esc.tipo}">${esc.tipo === 'peligro' ? 'Riesgo' : esc.tipo === 'neutro' ? 'Equilibrio' : 'Beneficio'}</span>
        </div>

        <div class="escenario__metrics">
          <div class="escenario__metric">
            <div class="escenario__metric-label">Unidades</div>
            <div class="escenario__metric-value">${formatNumber(unidades)}</div>
          </div>
          <div class="escenario__metric">
            <div class="escenario__metric-label">Ingresos</div>
            <div class="escenario__metric-value">${formatMoney(sim.ingresos)}</div>
          </div>
          <div class="escenario__metric">
            <div class="escenario__metric-label">Costos totales</div>
            <div class="escenario__metric-value">${formatMoney(sim.costosTotales)}</div>
          </div>
          <div class="escenario__metric">
            <div class="escenario__metric-label">${resultadoLabel}</div>
            <div class="escenario__metric-value ${resultadoClass}">${formatMoney(sim.resultado)}</div>
          </div>
        </div>

        <div class="chart-bar">
          <div class="chart-bar__header">
            <span class="chart-bar__label">${resultadoLabel}</span>
            <span class="chart-bar__value">${formatMoney(sim.resultado)}</span>
          </div>
          <div class="chart-bar__track">
            <div class="chart-bar__fill ${fillClass}" style="width: ${calcularAnchoBarra(sim.resultado, facturacionEquilibrio)}%"></div>
          </div>
        </div>
      </div>
    `;
  }).join('');

  escenariosContainer.innerHTML = escenariosHTML;
  explicacionBox.classList.remove('hidden');
  resultados.classList.remove('hidden');
  escenariosContainer.classList.remove('hidden');
}

/**
 * Para la barra: ancho relativo a la facturación de equilibrio (referencia visual).
 * Si resultado = 0, ancho 0; si es negativo, mostramos ancho proporcional a la pérdida.
 */
function calcularAnchoBarra(resultado, facturacionEquilibrio) {
  const referencia = Math.max(Math.abs(facturacionEquilibrio), 1);
  const pct = Math.min(100, (Math.abs(resultado) / referencia) * 100);
  return Math.max(0, Math.min(100, pct)).toFixed(1);
}

function mostrarError(msg) {
  errorBox.textContent = msg;
  errorBox.classList.remove('alert--hidden');
  resultados.classList.add('hidden');
  escenariosContainer.classList.add('hidden');
  explicacionBox.classList.add('hidden');
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  calcular();
});

['costos-fijos', 'precio-unidad', 'costo-variable'].forEach((id) => {
  const el = document.getElementById(id);
  if (el) {
    el.addEventListener('input', () => {
      if (resultados.children.length > 0) calcular();
    });
  }
});