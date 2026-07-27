// Generador de nombres para emprendimientos.
// Algoritmo local, sin APIs. Combina prefijos, sufijos, palabras clave y rubro.

import { prefijos, sufijos, palabrasPorRubro, conectores, palabrasComunes } from '../data/palabras-nombres.js';
import { showToast } from '../utils/toast.js';

const form = document.getElementById('nombres-form');
const resultsContainer = document.getElementById('nombres-results');
const countInput = document.getElementById('cantidad');
const errorBox = document.getElementById('nombres-error');

const CANTIDAD_MIN = 5;
const CANTIDAD_MAX = 30;
const MAX_LONGITUD = 22;

function getEstilo() {
  const checked = document.querySelector('input[name="estilo"]:checked');
  return checked ? checked.value : 'moderno';
}

function getRubro() {
  return document.getElementById('rubro').value || 'general';
}

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function joiner(parts) {
  // Une palabras, manejando conectores con espacio y prefijos/sufijos pegados.
  return parts
    .filter((p) => p && p.length > 0)
    .map((p, i) => {
      if (i === 0) return p;
      if (conectores.includes(p.toLowerCase())) return ' ' + p.toLowerCase() + ' ';
      return p;
    })
    .join('');
}

function normalizarClave(raw) {
  return String(raw)
    .split(/[,\n;]/)
    .map((w) => w.trim())
    .filter((w) => w.length > 0)
    .map((w) => capitalize(w.toLowerCase()))
    .slice(0, 5); // máx 5 palabras
}

function pickOne(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function generar() {
  errorBox.classList.add('alert--hidden');
  errorBox.textContent = '';

  const estilo = getEstilo();
  const rubro = getRubro();
  const palabrasClave = normalizarClave(document.getElementById('palabras-clave').value);
  const cantidad = Math.max(
    CANTIDAD_MIN,
    Math.min(CANTIDAD_MAX, Number(countInput.value) || 12)
  );

  const poolPrefijos = prefijos[estilo] ?? prefijos.moderno;
  const poolSufijos = sufijos[estilo] ?? sufijos.moderno;
  const poolRubro = palabrasPorRubro[rubro] ?? palabrasPorRubro.general;
  const poolBase = [...palabrasClave, ...palabrasComunes, ...poolRubro];

  const nombres = new Set();
  const nombresConTag = [];

  const variantes = [
    // 1. Prefijo + Palabra
    () => joiner([pickOne(poolPrefijos), pickOne(poolBase)]),
    // 2. Palabra + Sufijo
    () => joiner([pickOne(poolBase), pickOne(poolSufijos)]),
    // 3. Prefijo + Palabra + Sufijo
    () => joiner([pickOne(poolPrefijos), pickOne(poolBase), pickOne(poolSufijos)]),
    // 4. Palabra + Conector + Palabra
    () => joiner([pickOne(poolBase), pickOne(conectores), pickOne(poolBase)]),
    // 5. Doble palabra (estilo poético)
    () => joiner([pickOne(poolBase), pickOne(poolBase)]),
    // 6. Prefijo + Doble palabra
    () => joiner([pickOne(poolPrefijos), pickOne(poolBase), pickOne(poolBase)]),
  ];

  let intentos = 0;
  const maxIntentos = cantidad * 10;

  while (nombresConTag.length < cantidad && intentos < maxIntentos) {
    intentos++;
    const variante = pickOne(variantes);
    let nombre = capitalize(variante().trim().replace(/\s+/g, ' '));

    // Si el usuario pasó palabras clave, intentar incluirlas con más frecuencia
    if (palabrasClave.length > 0 && Math.random() < 0.5) {
      const clave = pickOne(palabrasClave);
      const choice = Math.random();
      if (choice < 0.33) nombre = capitalize(`${pickOne(poolPrefijos)} ${clave}`);
      else if (choice < 0.66) nombre = capitalize(`${clave} ${pickOne(poolSufijos)}`);
      else nombre = capitalize(`${clave} ${pickOne(poolBase)}`);
    }

    // Limpieza final
    nombre = nombre.replace(/\s+/g, ' ').trim();
    if (nombre.length < 3 || nombre.length > MAX_LONGITUD) continue;
    if (nombres.has(nombre.toLowerCase())) continue;
    nombres.add(nombre.toLowerCase());

    // Determinar estilo / patrón
    let tag = '';
    const lower = nombre.toLowerCase();
    if (poolPrefijos.some((p) => lower.startsWith(p.toLowerCase()))) tag = 'Prefijo';
    else if (palabrasClave.some((c) => lower.includes(c.toLowerCase()))) tag = 'Personalizado';
    else if (poolSufijos.some((s) => lower.endsWith(s.toLowerCase()))) tag = 'Sufijo';
    else if (lower.includes(' ')) tag = 'Compuesto';
    else tag = 'Corto';

    nombresConTag.push({ nombre, tag });
  }

  renderResults(nombresConTag);
}

function renderResults(items) {
  if (items.length === 0) {
    resultsContainer.innerHTML = `
      <div class="alert alert--info" style="grid-column: 1 / -1;">
        No pudimos generar nombres con esos parámetros. Intenta con otras palabras clave.
      </div>
    `;
    return;
  }

  resultsContainer.innerHTML = items
    .map(
      (item) => `
      <div class="name-item">
        <div>
          <span class="name-item__text">${item.nombre}</span>
          <span class="name-item__tag">${item.tag}</span>
        </div>
        <button type="button" class="name-item__copy" data-copy="${item.nombre}" aria-label="Copiar ${item.nombre}">
          <span class="copy-label">Copiar</span>
        </button>
      </div>
    `
    )
    .join('');

  // Event listeners para los botones de copiar
  resultsContainer.querySelectorAll('.name-item__copy').forEach((btn) => {
    btn.addEventListener('click', () => copyName(btn));
  });
}

async function copyName(btn) {
  const text = btn.getAttribute('data-copy');
  if (!text) return;

  try {
    await navigator.clipboard.writeText(text);
    btn.classList.add('name-item__copy--copied');
    const label = btn.querySelector('.copy-label');
    const original = label.textContent;
    label.textContent = '✓ Copiado';
    setTimeout(() => {
      btn.classList.remove('name-item__copy--copied');
      label.textContent = original;
    }, 1500);
    showToast(`"${text}" copiado al portapapeles`);
  } catch (err) {
    showToast('No se pudo copiar. Cópialo manualmente.');
  }
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  generar();
});

document.getElementById('regenerar').addEventListener('click', () => {
  generar();
});
