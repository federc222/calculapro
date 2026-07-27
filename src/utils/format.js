// Formateo de moneda y números.
// Usa la configuración regional del navegador.

/**
 * Formatea un número como moneda local.
 * @param {number} value
 * @param {string} [lang='es']
 */
export function formatMoney(value, lang = 'es') {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return new Intl.NumberFormat(lang, {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(value);
}

/**
 * Formatea un número con separadores de miles.
 */
export function formatNumber(value, decimals = 0) {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return new Intl.NumberFormat('es', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

/**
 * Formatea un porcentaje.
 */
export function formatPercent(value, decimals = 1) {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return `${value.toFixed(decimals)}%`;
}

/**
 * Lee un input numérico y devuelve null si está vacío, o el número en caso contrario.
 */
export function parseNumber(input) {
  if (input === null || input === undefined) return null;
  const raw = String(input).trim().replace(',', '.');
  if (raw === '') return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}
