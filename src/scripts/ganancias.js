// Calculadora de ganancias.
// Calcula ganancia neta, márgenes y muestra un gráfico de barras CSS puro.

import { formatMoney, parseNumber, formatPercent, formatNumber } from '../utils/format.js';

const form = document.getElementById('ganancias-form');
const resultados = document.getElementById('ganancias-results');
const errorBox = document.getElementById('ganancias-error');

const periodoSelect = document.getElementById('periodo');
const periodos = {
  mes: 'al mes',
  quincena: 'cada 15 días',
  semana: 'a la semana',
  dia: 'al día',
  anio: 'al año',
};

function calcularGanancias() {
  errorBox.classList.add('alert--hidden');
  errorBox.textContent = '';

  const ingresos = parseNumber((document.getElementById('ingresos')).value);
  const fijos = parseNumber((document.getElementById('costos-fijos')).value) ?? 0;
  const variables = parseNumber((document.getElementById('costos-variables')).value) ?? 0;
  const periodo = periodoSelect.value;

  if (ingresos === null || ingresos < 0) {
    return mostrarError('Ingresa un monto de ingresos válido.');
  }
  if (fijos < 0 || variables < 0) {
    return mostrarError('Los costos no pueden ser negativos.');
  }

  const costosTotales = fijos + variables;
  const gananciaBruta = ingresos - variables;
  const gananciaNeta = ingresos - costosTotales;
  const margenNeto = ingresos > 0 ? (gananciaNeta / ingresos) * 100 : 0;
  const margenBruto = ingresos > 0 ? (gananciaBruta / ingresos) * 100 : 0;
  const roi = costosTotales > 0 ? (gananciaNeta / costosTotales) * 100 : 0;
  const puntoEquilibrio = costosTotales; // Ingresos mínimos para no perder

  const enEquilibrio = Math.abs(gananciaNeta) < 0.01;
  const conPerdida = gananciaNeta < 0;
  const etiquetaPeriodo = periodos[periodo] ?? 'en el periodo';

  // Render
  const ingresoStr = formatMoney(ingresos);
  const costosStr = formatMoney(costosTotales);
  const gananciaStr = formatMoney(gananciaNeta);
  const margenClass = conPerdida ? 'result-card__value--danger' : 'result-card__value--success';

  // Tarjetas de resultados
  resultados.innerHTML = `
    <div class="result-card">
      <div class="result-card__label">Ingresos totales</div>
      <div class="result-card__value">${ingresoStr}</div>
      <div class="result-card__sub">${etiquetaPeriodo}</div>
    </div>
    <div class="result-card">
      <div class="result-card__label">Costos totales</div>
      <div class="result-card__value">${costosStr}</div>
      <div class="result-card__sub">Fijos ${formatMoney(fijos)} + Variables ${formatMoney(variables)}</div>
    </div>
    <div class="result-card">
      <div class="result-card__label">${conPerdida ? 'Pérdida' : enEquilibrio ? 'Punto de equilibrio' : 'Ganancia neta'}</div>
      <div class="result-card__value ${margenClass}">${gananciaStr}</div>
      <div class="result-card__sub">${etiquetaPeriodo}</div>
    </div>
  `;

  // Tabla resumen
  const tablaContainer = document.getElementById('ganancias-tabla');
  tablaContainer.innerHTML = `
    <table class="summary-table">
      <thead>
        <tr>
          <th>Concepto</th>
          <th>Monto</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Ingresos</td>
          <td>${formatMoney(ingresos)}</td>
        </tr>
        <tr>
          <td>(-) Costos variables</td>
          <td>${formatMoney(variables)}</td>
        </tr>
        <tr>
          <td><strong>Ganancia bruta</strong></td>
          <td><strong>${formatMoney(gananciaBruta)}</strong> (${formatPercent(margenBruto)})</td>
        </tr>
        <tr>
          <td>(-) Costos fijos</td>
          <td>${formatMoney(fijos)}</td>
        </tr>
        <tr>
          <td>${conPerdida ? 'Pérdida' : 'Ganancia neta'}</td>
          <td>${formatMoney(gananciaNeta)} (${formatPercent(margenNeto)})</td>
        </tr>
      </tbody>
    </table>
  `;

  // Gráfico de barras (CSS puro)
  const maxValor = Math.max(ingresos, costosTotales, Math.abs(gananciaNeta), 1);
  const pctIngresos = Math.min(100, (ingresos / maxValor) * 100);
  const pctCostos = Math.min(100, (costosTotales / maxValor) * 100);
  const pctGanancia = Math.min(100, (Math.abs(gananciaNeta) / maxValor) * 100);

  const fillGanancia = conPerdida ? 'chart-bar__fill--loss' : 'chart-bar__fill--profit';

  document.getElementById('ganancias-chart').innerHTML = `
    <div class="chart-bar">
      <div class="chart-bar__header">
        <span class="chart-bar__label">Ingresos</span>
        <span class="chart-bar__value">${ingresoStr}</span>
      </div>
      <div class="chart-bar__track">
        <div class="chart-bar__fill chart-bar__fill--income" style="width: ${pctIngresos}%"></div>
      </div>
    </div>
    <div class="chart-bar">
      <div class="chart-bar__header">
        <span class="chart-bar__label">Costos totales</span>
        <span class="chart-bar__value">${costosStr}</span>
      </div>
      <div class="chart-bar__track">
        <div class="chart-bar__fill chart-bar__fill--costs" style="width: ${pctCostos}%"></div>
      </div>
    </div>
    <div class="chart-bar">
      <div class="chart-bar__header">
        <span class="chart-bar__label">${conPerdida ? 'Pérdida' : 'Ganancia neta'}</span>
        <span class="chart-bar__value">${gananciaStr}</span>
      </div>
      <div class="chart-bar__track">
        <div class="chart-bar__fill ${fillGanancia}" style="width: ${pctGanancia}%"></div>
      </div>
    </div>
  `;

  // Insights
  const insightsContainer = document.getElementById('ganancias-insights');
  let insights = [];

  if (conPerdida) {
    insights.push(`<strong>⚠️ Estás en pérdidas.</strong> Te faltan ${formatMoney(Math.abs(gananciaNeta))} para cubrir tus costos.`);
    insights.push(`Para alcanzar el punto de equilibrio necesitas ${formatMoney(puntoEquilibrio)} de ingresos.`);
  } else if (enEquilibrio) {
    insights.push(`Estás justo en el punto de equilibrio. Cualquier costo adicional generará pérdidas.`);
  } else {
    insights.push(`Por cada peso que vendes, te quedan <strong>${formatMoney(gananciaNeta/ingresos)}</strong> después de pagar todos los costos.`);
    if (margenNeto >= 20) insights.push(`Tu margen neto (${formatPercent(margenNeto)}) es saludable.`);
    else if (margenNeto >= 10) insights.push(`Tu margen neto (${formatPercent(margenNeto)}) es aceptable, pero podría mejorar.`);
    else insights.push(`Tu margen neto (${formatPercent(margenNeto)}) es bajo. Considera subir precios o reducir costos.`);
  }

  if (roi > 0) {
    insights.push(`Retorno sobre la inversión (ROI): <strong>${formatPercent(roi)}</strong>.`);
  }

  insightsContainer.innerHTML = insights.map((i) => `<li>${i}</li>`).join('');

  resultados.classList.remove('hidden');
  document.getElementById('ganancias-secondary').classList.remove('hidden');
}

function mostrarError(msg) {
  errorBox.textContent = msg;
  errorBox.classList.remove('alert--hidden');
  resultados.classList.add('hidden');
  document.getElementById('ganancias-secondary').classList.add('hidden');
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  calcularGanancias();
});

['ingresos', 'costos-fijos', 'costos-variables'].forEach((id) => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('input', () => {
    if (resultados.children.length > 0) calcularGanancias();
  });
});

periodoSelect.addEventListener('change', () => {
  if (resultados.children.length > 0) calcularGanancias();
});
