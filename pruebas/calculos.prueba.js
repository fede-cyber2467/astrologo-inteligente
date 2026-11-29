/* Pruebas de los cálculos del plan completo. Correr con: node pruebas/calculos.prueba.js */
var M = require('../js/motor.js'), C = require('../js/calculos.js'), assert = require('assert');
var ok = 0; function t(nombre, f) { f(); ok++; console.log('ok  ' + nombre); }

t('numerología: reducir conserva los números maestros solo si se pide', function () {
  assert.strictEqual(C.reducir(29, true), 11); assert.strictEqual(C.reducir(29), 2); assert.strictEqual(C.reducir(1990), 1); assert.strictEqual(C.reducir(22, true), 22);
});
t('numerología: camino de vida del 15/7/1990 es 5', function () {
  // mes 7 + día 15→6 + año 1990→19→10→1 = 14 → 5
  assert.strictEqual(C.numerologia('', '1990-07-15', '2026-11-28').camino, 5);
});
t('numerología: camino de vida maestro (29/11/1975 → 11+11+22=44→8; 2/9/1971 → 2+9+9=20→2)', function () {
  assert.strictEqual(C.numerologia('', '1975-11-29', '2026-01-01').camino, 8);
  assert.strictEqual(C.numerologia('', '1971-09-02', '2026-01-01').camino, 2);
});
t('numerología: nombre JUAN = 1+3+1+5 = 10 → 1; alma U+A = 4; personalidad J+N = 6', function () {
  var n = C.numerologia('Juan', '1990-07-15', '2026-11-28');
  assert.strictEqual(n.expresion, 1); assert.strictEqual(n.alma, 4); assert.strictEqual(n.personalidad, 6);
});
t('numerología: acentos y ñ (Ñ vale como N); la Y es vocal en Betty y consonante en Yolanda', function () {
  assert.strictEqual(C.numerologia('Peña', '2000-01-01', '2026-01-01').expresion, C.numerologia('Pena', '2000-01-01', '2026-01-01').expresion);
  assert.strictEqual(C.numerologia('José', '2000-01-01', '2026-01-01').expresion, C.numerologia('Jose', '2000-01-01', '2026-01-01').expresion);
  assert.strictEqual(C.numerologia('Betty', '2000-01-01', '2026-01-01').alma, C.reducir(5 + 7, true));   // E + Y
  assert.strictEqual(C.numerologia('Yolanda', '2000-01-01', '2026-01-01').alma, C.reducir(6 + 1 + 1, true)); // O + A + A
});
t('numerología: año personal 2026 para el 15/7 = 7+6+1 = 14 → 5; mes de noviembre = 5+11 = 16 → 7', function () {
  var n = C.numerologia('', '1990-07-15', '2026-11-28');
  assert.strictEqual(n.anioPersonal, 5); assert.strictEqual(n.mesPersonal, 7); assert.strictEqual(n.diaPersonal, C.reducir(7 + 28));
});
t('numerología: sin nombre no inventa números del nombre', function () {
  var n = C.numerologia('', '1990-07-15', '2026-11-28'); assert.strictEqual(n.expresion, null); assert.strictEqual(n.alma, null);
});

var nacA = M.localAUTC(1985, 3, 12, 14, 30, 'America/Argentina/Buenos_Aires'), cA = M.carta(nacA, -34.6, -58.38);
var nacB = M.localAUTC(1990, 7, 15, 8, 5, 'America/Argentina/Cordoba'), cB = M.carta(nacB, -32.95, -60.64);

t('revolución solar: el Sol vuelve al grado natal con error menor a 0,001°', function () {
  [new Date(Date.UTC(2026, 10, 28)), new Date(Date.UTC(2027, 2, 12, 23)), new Date(Date.UTC(2027, 2, 13, 12)), new Date(Date.UTC(2000, 0, 1))].forEach(function (ref) {
    var r = C.revolucionSolar(cA, nacA, ref, -34.6, -58.38);
    assert.ok(r.errorSol < 0.001, 'error ' + r.errorSol);
    assert.ok(r.inicio <= ref && ref < r.fin, 'la referencia tiene que caer dentro del año solar: ' + r.inicio.toISOString() + ' / ' + ref.toISOString() + ' / ' + r.fin.toISOString());
    var dias = (r.fin - r.inicio) / 86400000; assert.ok(dias > 365.1 && dias < 365.4, 'duración ' + dias);
  });
});
t('revolución solar: la edad y las casas son coherentes', function () {
  var r = C.revolucionSolar(cA, nacA, new Date(Date.UTC(2026, 10, 28)), -34.6, -58.38);
  assert.strictEqual(r.edad, 41);
  assert.ok(r.solCasa >= 1 && r.solCasa <= 12 && r.lunaCasa >= 1 && r.lunaCasa <= 12 && r.ascCasaNatal >= 1 && r.ascCasaNatal <= 12);
  assert.strictEqual(r.inicio.getUTCFullYear(), 2026); assert.strictEqual(r.inicio.getUTCMonth(), 2);
});

t('sinastría: devuelve tono, cuatro temas y contactos con frase', function () {
  var s = C.sinastria(cA, cB, { nombreA: 'Ana', nombreB: 'Beto' });
  assert.strictEqual(s.areas.length, 4); assert.ok(s.tono.txt && s.tono.cls);
  s.contactos.forEach(function (x) { assert.ok(x.frase.indexOf('Ana') >= 0 && x.frase.indexOf('Beto') >= 0); assert.ok(x.orbe <= 6); });
  assert.ok(!s.contactos.some(function (x) { return (x.a === 'jupiter' || x.a === 'saturno') && (x.b === 'jupiter' || x.b === 'saturno'); }), 'no cuenta contactos de generación');
});
t('sinastría: es simétrica en el puntaje total', function () {
  var s1 = C.sinastria(cA, cB), s2 = C.sinastria(cB, cA);
  assert.ok(Math.abs(s1.total - s2.total) < 1e-9); assert.strictEqual(s1.contactos.length, s2.contactos.length);
});
t('sinastría: el tipo de vínculo cambia el nombre del tema de atracción', function () {
  assert.strictEqual(C.sinastria(cA, cB, { tipo: 'pareja' }).areas[1].nombre, 'Atracción');
  assert.strictEqual(C.sinastria(cA, cB, { tipo: 'trabajo' }).areas[1].nombre, 'Energía');
});

// Reparto de tonos sobre 3000 pares al azar, para ver que los cortes no dejan casi todo en una sola etiqueta
var semilla = 12345; function azar() { semilla = (semilla * 1103515245 + 12345) % 2147483648; return semilla / 2147483648; }
function cartaAzar() { return M.carta(new Date(Date.UTC(1950, 0, 1) + azar() * 60 * 365.25 * 86400000), azar() * 100 - 50, azar() * 360 - 180); }
var cuenta = {}, N = 3000, tot = [];
for (var i = 0; i < N; i++) { var s = C.sinastria(cartaAzar(), cartaAzar()); cuenta[s.tono.txt] = (cuenta[s.tono.txt] || 0) + 1; tot.push(s.total); }
tot.sort(function (a, b) { return a - b; });
console.log('reparto de tonos:', Object.keys(cuenta).map(function (k) { return k + ' ' + Math.round(cuenta[k] / N * 100) + '%'; }).join(' · '));
console.log('percentiles del total: p15', tot[Math.floor(N * .15)].toFixed(1), 'p45', tot[Math.floor(N * .45)].toFixed(1), 'p80', tot[Math.floor(N * .8)].toFixed(1));
t('sinastría: ningún tono se queda con más del 45% ni con menos del 8% de los pares', function () {
  Object.keys(cuenta).forEach(function (k) { var p = cuenta[k] / N; assert.ok(p <= 0.45 && p >= 0.08, k + ' ' + p); });
  assert.strictEqual(Object.keys(cuenta).length, 4);
});
console.log('\n' + ok + ' pruebas pasaron');
