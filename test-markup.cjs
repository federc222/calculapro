// Test E2E con jsdom para la calculadora de markup.
const { JSDOM } = require('jsdom');
const fs = require('fs');
const path = require('path');

function loadEsmModule(filePath) {
  const code = fs.readFileSync(filePath, 'utf-8');
  const fns = [];
  const re = /export\s+(?:function\s+(\w+)|const\s+(\w+)\s*=\s*([^;]+))/g;
  let m;
  while ((m = re.exec(code)) !== null) {
    const name = m[1] || m[2];
    if (m[1]) fns.push(`exports.${name} = ${name};`);
  }
  const stripped = code.replace(/export\s+(function\s+\w+|const\s+\w+\s*=\s*)/g, '$1');
  const wrapper = new Function('exports', 'module', stripped + '\n' + fns.join('\n'));
  const exports = {};
  wrapper(exports, { exports });
  return exports;
}

const formatSrc = fs.readFileSync(path.join(__dirname, 'src', 'utils', 'format.js'), 'utf-8');

const html = fs.readFileSync(
  path.join(__dirname, 'dist', 'calculadoras', 'markup', 'index.html'),
  'utf-8'
);
const htmlLimpio = html.replace(/src="[^"]*"/g, 'src=""').replace(/href="[^"]*"/g, 'href=""');

const dom = new JSDOM(htmlLimpio, { runScripts: 'outside-only', pretendToBeVisual: true });
const { window } = dom;
const { document } = window;

const consolaErrores = [];
const consolaWarn = [];
window.console = {
  log: function () {},
  warn: function () { consolaWarn.push(Array.prototype.slice.call(arguments).join(' ')); },
  error: function () { consolaErrores.push(Array.prototype.slice.call(arguments).join(' ')); },
  info: function () {},
  debug: function () {},
};
window.addEventListener('error', (e) => consolaErrores.push(`uncaught: ${e.message}`));

let scriptContent = fs.readFileSync(
  path.join(__dirname, 'src', 'scripts', 'markup.js'),
  'utf-8'
);
scriptContent = scriptContent.replace(/^import\s*\{[^}]+\}\s*from\s*['"][^'"]+['"];?\s*$/gm, '');

const finalScript = formatSrc.replace(/export\s+(function\s+\w+)/g, '$1') + '\n' + scriptContent;

try {
  window.eval(finalScript);
  console.log('✓ Script cargado sin excepciones\n');
} catch (e) {
  console.error('✗ Excepción al cargar:', e.message);
  process.exit(1);
}

const form = document.getElementById('markup-form');
console.log('Form #markup-form:', !!form ? '✓' : '✗');
['costo-markup', 'porcentaje-markup', 'iva-markup'].forEach((id) => {
  const el = document.getElementById(id);
  console.log(`Input #${id}:`, el ? '✓' : '✗');
});

let testPasados = 0;
let testFallados = 0;
function check(cond, msg) {
  if (cond) { testPasados++; console.log('✓', msg); }
  else { testFallados++; console.log('✗', msg); }
}

console.log('\n--- TEST 1: Costo 100, markup 50%, IVA 0 ---');
document.getElementById('costo-markup').value = '100';
document.getElementById('porcentaje-markup').value = '50';
document.getElementById('iva-markup').value = '0';

form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));

const resultados = document.getElementById('markup-results');
check(resultados.children.length === 4, `4 tarjetas (hay ${resultados.children.length})`);

if (resultados.children.length > 0) {
  const texto = resultados.textContent.replace(/\s+/g, ' ').trim();
  console.log('\nContenido:', texto);
  check(texto.includes('150,00'), 'Contiene precio 150,00 (100 * 1.5)');
  check(texto.includes('50,00'), 'Contiene ganancia 50,00');
  check(texto.includes('33,3%'), 'Contiene margen 33,3%');
}

console.log('\n--- TEST 2: Costo 1000, markup 100%, IVA 21% ---');
document.getElementById('costo-markup').value = '1000';
document.getElementById('porcentaje-markup').value = '100';
document.getElementById('iva-markup').value = '21';

form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));

const texto2 = resultados.textContent.replace(/\s+/g, ' ').trim();
console.log('\nContenido:', texto2);
check(texto2.includes('2000,00'), 'Precio sin IVA = 2000,00');
check(texto2.includes('2420,00'), 'Precio final = 2420,00 (2000 * 1.21)');
check(texto2.includes('420,00'), 'Importe IVA = 420,00');
check(texto2.includes('1000,00'), 'Ganancia = 1000,00');
check(texto2.includes('50,0%'), 'Margen real = 50%');

console.log('\n--- TEST 3: Visualización markup-flow ---');
const visual = document.getElementById('markup-visual');
check(visual.children.length > 0, 'Visualización renderizada');
check(!visual.classList.contains('hidden'), 'Visualización visible');

console.log('\n--- TEST 4: Caja explicativa ---');
const explicacion = document.getElementById('markup-explicacion');
check(explicacion && !explicacion.classList.contains('hidden'), 'Explicación "¿Qué es markup?" visible');
const expTexto = explicacion.textContent.replace(/\s+/g, ' ').trim();
check(expTexto.includes('markup') && expTexto.includes('33,3%'), 'Explicación contiene ejemplo de 33,3%');

console.log('\n--- TEST 5: Validación - costo vacío ---');
document.getElementById('costo-markup').value = '';
document.getElementById('porcentaje-markup').value = '50';
document.getElementById('iva-markup').value = '0';
form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
const errorBox = document.getElementById('markup-error');
check(!errorBox.classList.contains('alert--hidden'), 'Error visible con costo vacío');
check(errorBox.textContent.toLowerCase().includes('costo'), `Mensaje: "${errorBox.textContent}"`);

console.log('\n--- TEST 6: Validación - costo = 0 ---');
document.getElementById('costo-markup').value = '0';
document.getElementById('porcentaje-markup').value = '50';
form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
check(!errorBox.classList.contains('alert--hidden'), 'Error visible con costo = 0');

console.log('\n--- TEST 7: Validación - costo negativo ---');
document.getElementById('costo-markup').value = '-50';
form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
check(!errorBox.classList.contains('alert--hidden'), 'Error visible con costo negativo');

console.log('\n--- TEST 8: Validación - markup negativo ---');
document.getElementById('costo-markup').value = '100';
document.getElementById('porcentaje-markup').value = '-10';
form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
check(!errorBox.classList.contains('alert--hidden'), 'Error visible con markup negativo');
check(errorBox.textContent.toLowerCase().includes('markup') || errorBox.textContent.toLowerCase().includes('recargo'), `Mensaje: "${errorBox.textContent}"`);

console.log('\n--- TEST 9: Validación - IVA > 100 ---');
document.getElementById('costo-markup').value = '100';
document.getElementById('porcentaje-markup').value = '50';
document.getElementById('iva-markup').value = '150';
form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
check(!errorBox.classList.contains('alert--hidden'), 'Error visible con IVA > 100');

console.log('\n--- TEST 10: Validación - markup > 100% (permitido) ---');
document.getElementById('iva-markup').value = '0';
document.getElementById('porcentaje-markup').value = '250';
form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
const errorTras = errorBox.classList.contains('alert--hidden');
const resultadosTras = resultados.children.length;
check(errorTras, 'Markup 250% permitido (sin error)');
check(resultadosTras === 4, 'Resultados renderizados');
const texto3 = resultados.textContent.replace(/\s+/g, ' ').trim();
check(texto3.includes('350,00'), 'Precio 100 + 250% = 350,00');

console.log('\n--- TEST 11: Markup 0% (precio = costo) ---');
document.getElementById('porcentaje-markup').value = '0';
form.dispatchEvent(new window.Event('submit', { bubbles: true, cancelable: true }));
const texto4 = resultados.textContent.replace(/\s+/g, ' ').trim();
check(texto4.includes('100,00'), 'Precio = costo = 100,00 cuando markup 0%');

console.log('\n========================================');
console.log(`RESUMEN: ${testPasados} tests pasados, ${testFallados} fallados`);
console.log('Errores en consola:', consolaErrores.length === 0 ? '0 ✓' : consolaErrores);
console.log('Warnings:', consolaWarn.length === 0 ? '0 ✓' : consolaWarn);
console.log('========================================');

if (testFallados === 0 && consolaErrores.length === 0) {
  console.log('\n✅ TODOS LOS TESTS PASARON.');
  process.exit(0);
} else {
  console.log('\n✗ Hay tests fallidos.');
  process.exit(1);
}