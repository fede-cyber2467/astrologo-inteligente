/* Cálculos del plan completo: sinastría (compatibilidad entre dos cartas), revolución solar y numerología.
   Todo es cálculo determinista; los textos son plantillas en lenguaje llano. Zodíaco tropical, casas de signo entero. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./motor.js'));
  else root.Calculos = factory(root.Motor);
})(this, function (M) {
  'use strict';
  var DIA = 86400000;

  /* ======================= SINASTRÍA ======================= */
  var IDS = ['sol', 'luna', 'mercurio', 'venus', 'marte', 'jupiter', 'saturno'];
  var PESO = { sol: 3, luna: 3, venus: 3, marte: 2.5, asc: 2.5, mercurio: 2, saturno: 2, jupiter: 1.5 };
  var NOMBRE = { sol: 'Sol', luna: 'Luna', mercurio: 'Mercurio', venus: 'Venus', marte: 'Marte', jupiter: 'Júpiter', saturno: 'Saturno', asc: 'Ascendente' };
  // Qué pone en juego cada punto, dicho en llano
  var TEMA = { sol: 'la identidad', luna: 'las emociones', mercurio: 'la forma de pensar', venus: 'la forma de querer', marte: 'el deseo y el impulso',
    jupiter: 'las ganas de crecer', saturno: 'el sentido del deber', asc: 'la manera de encarar la vida' };
  var LENTOS = { jupiter: 1, saturno: 1 };
  var ATRACCION = { 'marte-venus': 1, 'asc-marte': 1, 'asc-venus': 1, 'sol-venus': 1, 'marte-sol': 1, 'marte-marte': 1, 'venus-venus': 1, 'luna-marte': 1 };

  function puntos(c) { var o = IDS.map(function (id) { return { id: id, lon: c.pos[id].lon }; }); o.push({ id: 'asc', lon: c.asc }); return o; }
  function par(a, b) { return a < b ? a + '-' + b : b + '-' + a; }
  function orbeMax(a, b, asp) {
    var o = (a === 'sol' || a === 'luna' || b === 'sol' || b === 'luna') ? 6 : 4;
    if (a === 'asc' || b === 'asc') o = Math.min(o, 4);
    if (asp.id === 'sext') o = Math.min(o, 3);
    return o;
  }
  /** Cuánto suma o resta un contacto, de -1 a +1. */
  function valor(a, b, asp) {
    var k = par(a, b), sat = a === 'saturno' || b === 'saturno', mar = a === 'marte' || b === 'marte';
    if (asp.tipo === 'armonico') return sat ? 0.8 : 1;
    if (asp.tipo === 'tenso') {
      if (k === 'marte-venus') return 0.2;                    // química con chispas
      if (k === 'luna-sol' && asp.id === 'opos') return 0.2;  // complementarios
      return asp.id === 'opos' ? -0.5 : -0.8;
    }
    if (sat) return -0.4;                                     // conjunción con Saturno: peso y compromiso
    if (k === 'marte-venus') return 1;
    if (mar) return k === 'marte-marte' ? 0.3 : 0.2;
    return 1;
  }
  function areaDe(a, b) {
    if (a === 'mercurio' || b === 'mercurio') return 'dialogo';
    if (LENTOS[a] || LENTOS[b]) return 'proyecto';
    if (ATRACCION[par(a, b)]) return 'atraccion';
    return 'sintonia';
  }
  var AREAS = [
    { id: 'sintonia', n: 'Sintonía', fluye: 'Se sienten cómodos juntos: lo que uno necesita para estar bien, el otro tiende a darlo sin esfuerzo.',
      mixta: 'Hay sintonía en algunas cosas y desencuentros en otras: conviene decir lo que cada uno necesita en vez de esperar que el otro lo adivine.',
      trabajo: 'Sus ritmos emocionales son distintos: lo que a uno lo calma, al otro puede inquietarlo. Se puede, pero pide paciencia y hablar claro.',
      nada: 'No hay contactos fuertes en este tema: la sintonía se construye con el tiempo, no viene dada.' },
    { id: 'atraccion', n: 'Atracción', nOtro: 'Energía',
      fluye: 'Hay química: gusto mutuo y ganas de acercarse.', mixta: 'Hay atracción con chispas: lo mismo que los acerca puede hacerlos chocar.',
      trabajo: 'El deseo y el cariño van a destiempo: uno busca cuando el otro necesita espacio.', nada: 'La atracción no es lo que más marca este vínculo en las cartas.',
      fluyeOtro: 'Se potencian: juntos tienen empuje y ganas de hacer.', mixtaOtro: 'Se activan mutuamente, para bien y para discutir.',
      trabajoOtro: 'Compiten o se irritan con facilidad: conviene repartir bien quién hace qué.', nadaOtro: 'No hay una chispa especial marcada, ni a favor ni en contra.' },
    { id: 'dialogo', n: 'Diálogo', fluye: 'Se entienden hablando: las ideas van y vienen con facilidad.', mixta: 'Se entienden en algunos temas y se enredan en otros.',
      trabajo: 'Piensan y hablan distinto: es fácil que se malinterpreten. Ayuda preguntar antes de suponer.',
      nada: 'La comunicación no está marcada ni a favor ni en contra: depende de ustedes.' },
    { id: 'proyecto', n: 'Proyecto en común', fluye: 'El vínculo tiene con qué durar: se dan confianza y sostén.',
      mixta: 'Hay ganas de construir, con momentos en que uno siente al otro como un freno o una exigencia.',
      trabajo: 'Aparecen el peso y la exigencia: uno puede sentirse juzgado o limitado por el otro. Los acuerdos claros ayudan.',
      nada: 'No hay un lazo fuerte de compromiso marcado en las cartas: se elige día a día.' }
  ];

  function fraseContacto(x, nomA, nomB) {
    var verbo = x.asp.tipo === 'armonico' ? 'se llevan bien' : x.asp.tipo === 'tenso' ? (x.valor > 0 ? 'se atraen y chocan a la vez' : 'chocan') : (x.valor < 0 ? 'se pesan mutuamente' : 'se mezclan con fuerza');
    var sujeto = x.a === x.b ? cap(TEMA[x.a]) + ' de ' + nomA + ' y la de ' + nomB : cap(TEMA[x.a]) + ' de ' + nomA + ' y ' + TEMA[x.b] + ' de ' + nomB;
    return sujeto + ' ' + verbo + ' (' + NOMBRE[x.a] + ' en ' + x.asp.n + ' con ' + NOMBRE[x.b] + ').';
  }
  function cap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }

  /**
   * Compara dos cartas. tipo: 'pareja' (por defecto), 'cercano' (amistad o familia) o 'trabajo'.
   * Devuelve el tono general, cuatro temas con su estado y la lista de contactos entre las cartas.
   */
  function sinastria(cA, cB, opc) {
    opc = opc || {};
    var nomA = opc.nombreA || 'A', nomB = opc.nombreB || 'B', pareja = (opc.tipo || 'pareja') === 'pareja';
    var pa = puntos(cA), pb = puntos(cB), contactos = [];
    pa.forEach(function (a) {
      pb.forEach(function (b) {
        if (LENTOS[a.id] && LENTOS[b.id]) return;             // contactos de generación: dicen de la edad, no del vínculo
        var r = M.aspectoEntre(a.lon, b.lon, 6);
        if (!r) return;
        var om = orbeMax(a.id, b.id, r.asp);
        if (r.orbe > om) return;
        var v = valor(a.id, b.id, r.asp), peso = (PESO[a.id] + PESO[b.id]) / 2 * (1 - 0.6 * r.orbe / om);
        contactos.push({ a: a.id, b: b.id, na: NOMBRE[a.id], nb: NOMBRE[b.id], asp: r.asp, orbe: r.orbe, valor: v, peso: peso, puntos: v * peso, area: areaDe(a.id, b.id) });
      });
    });
    contactos.sort(function (x, y) { return Math.abs(y.puntos) - Math.abs(x.puntos); });
    contactos.forEach(function (x) { x.frase = fraseContacto(x, nomA, nomB); });
    var total = 0;
    var areas = AREAS.map(function (ar) {
      var mios = contactos.filter(function (x) { return x.area === ar.id; }), p = 0;
      mios.forEach(function (x) { p += x.puntos; });
      total += p;
      var estado = !mios.length ? 'nada' : p >= 1.5 ? 'fluye' : p <= -1.2 ? 'trabajo' : 'mixta';
      var otro = ar.id === 'atraccion' && !pareja;
      return { id: ar.id, nombre: otro ? ar.nOtro : ar.n, estado: estado, cls: estado === 'fluye' ? 'bien' : estado === 'trabajo' ? 'mal' : 'medio',
        etiqueta: { fluye: 'fluye', mixta: 'mixto', trabajo: 'pide trabajo', nada: 'sin marcas fuertes' }[estado],
        texto: ar[estado + (otro ? 'Otro' : '')], puntos: p, contactos: mios.length };
    });
    var tono = total >= 9 ? { txt: 'Vínculo muy afín', cls: 'bien' } : total >= 3.5 ? { txt: 'Vínculo afín', cls: 'bien' } : total > -1.5 ? { txt: 'Vínculo mixto', cls: 'medio' } : { txt: 'Vínculo desafiante', cls: 'mal' };
    var une = contactos.filter(function (x) { return x.puntos > 0; })[0] || null, pide = contactos.filter(function (x) { return x.puntos < 0; })[0] || null;
    function casas(de, en) { return ['sol', 'luna', 'venus'].map(function (id) { return { id: id, n: NOMBRE[id], casa: en.casaDe(de.pos[id].lon) }; }); }
    return { tono: tono, total: total, areas: areas, contactos: contactos, une: une, pide: pide,
      casasDeBenA: casas(cB, cA), casasDeAenB: casas(cA, cB), tipo: opc.tipo || 'pareja' };
  }

  /* ======================= REVOLUCIÓN SOLAR ======================= */
  /**
   * Carta del instante en que el Sol vuelve a su posición natal, para el año solar que contiene a `ref`.
   * lat/lon: el lugar donde la persona vive (ahí se levanta la carta del año).
   */
  function revolucionSolar(natal, nac, ref, lat, lon) {
    var obj = natal.pos.sol.lon, prof = M.profeccion(natal, nac, ref);
    function f(ms) { return M.dif(M.posiciones(new Date(ms), ['sol']).sol.lon, obj); }
    function retorno(centro) {
      var a = centro - 3 * DIA, b = centro + 3 * DIA, fa = f(a);
      for (var i = 0; i < 40; i++) { var m = (a + b) / 2, fm = f(m); if ((fa < 0) === (fm < 0)) { a = m; fa = fm; } else b = m; }
      return new Date(Math.round((a + b) / 2 / 1000) * 1000);
    }
    var inicio = retorno(+prof.desde);
    // El cumpleaños de calendario puede caer un día antes o después del retorno exacto
    if (inicio > ref) { var ant = new Date(prof.desde); ant.setUTCFullYear(ant.getUTCFullYear() - 1); inicio = retorno(+ant); }
    var sig = new Date(inicio); sig.setUTCFullYear(sig.getUTCFullYear() + 1);
    var fin = retorno(+sig);
    if (fin <= ref) { inicio = fin; sig = new Date(inicio); sig.setUTCFullYear(sig.getUTCFullYear() + 1); fin = retorno(+sig); }
    var c = M.carta(inicio, lat, lon), reg = c.regenteAsc;
    var angulares = M.PLANETAS.filter(function (p) { var k = c.pos[p.id].casa; return p.id !== 'sol' && (k === 1 || k === 4 || k === 7 || k === 10); })
      .map(function (p) { return { id: p.id, n: p.n, casa: c.pos[p.id].casa }; });
    return {
      inicio: inicio, fin: fin, edad: Math.round((inicio - nac) / (365.2422 * DIA)), carta: c,
      ascSigno: c.signoAsc, ascCasaNatal: natal.casaDe(c.asc),
      solCasa: c.pos.sol.casa, lunaSigno: c.pos.luna.signo, lunaCasa: c.pos.luna.casa,
      regente: reg, regenteSigno: c.pos[reg].signo, regenteCasa: c.pos[reg].casa, regenteRetro: c.pos[reg].retro,
      angulares: angulares, errorSol: Math.abs(M.dif(c.pos.sol.lon, obj))
    };
  }

  /* ======================= NUMEROLOGÍA (pitagórica) ======================= */
  var LETRA = { a: 1, b: 2, c: 3, d: 4, e: 5, f: 6, g: 7, h: 8, i: 9, j: 1, k: 2, l: 3, m: 4, n: 5, o: 6, p: 7, q: 8, r: 9, s: 1, t: 2, u: 3, v: 4, w: 5, x: 6, y: 7, z: 8 };
  var VOCAL = { a: 1, e: 1, i: 1, o: 1, u: 1 };
  var NUM = {
    1: { n: 'Iniciativa', t: 'independencia, decisión y ganas de abrir camino', d: 'aprender a no hacerlo todo por tu cuenta' },
    2: { n: 'Cooperación', t: 'sensibilidad, tacto y talento para acompañar', d: 'no postergarte por los demás' },
    3: { n: 'Expresión', t: 'creatividad, palabra y alegría de compartir', d: 'sostener el foco y terminar lo que empiezas' },
    4: { n: 'Construcción', t: 'orden, constancia y trabajo bien hecho', d: 'soltar la rigidez cuando haga falta' },
    5: { n: 'Libertad', t: 'cambio, curiosidad y gusto por lo nuevo', d: 'comprometerte sin sentirte atrapado' },
    6: { n: 'Cuidado', t: 'responsabilidad, afecto y sentido de familia', d: 'cuidar sin cargar con todo' },
    7: { n: 'Búsqueda interior', t: 'análisis, profundidad y necesidad de entender', d: 'abrirte y confiar en los demás' },
    8: { n: 'Realización', t: 'ambición, capacidad de gestión y logros concretos', d: 'que el poder y el dinero no lo ocupen todo' },
    9: { n: 'Humanismo', t: 'generosidad, mirada amplia y sentido de servicio', d: 'cerrar etapas y soltar' },
    11: { n: 'Inspiración (número maestro)', t: 'intuición, sensibilidad fina y capacidad de inspirar a otros', d: 'bajar a tierra tanta intensidad' },
    22: { n: 'Gran construcción (número maestro)', t: 'visión grande con capacidad de volverla real', d: 'no abrumarte por la magnitud de lo que te propones' },
    33: { n: 'Guía y servicio (número maestro)', t: 'entrega, enseñanza y amor puesto al servicio', d: 'no olvidarte de ti' }
  };
  var ANIO = {
    1: 'comienzos: año para iniciar, decidir y sembrar', 2: 'paciencia y vínculos: año para cooperar y dejar madurar', 3: 'expresión: año para mostrarte, crear y disfrutar',
    4: 'trabajo y orden: año para construir bases', 5: 'cambio: año de movimiento, viajes y novedades', 6: 'hogar y responsabilidades: año de familia y compromisos',
    7: 'pausa interior: año para estudiar, revisar y descansar', 8: 'cosecha: año de logros, dinero y decisiones de peso', 9: 'cierre: año para terminar, soltar y hacer lugar al ciclo nuevo'
  };
  function sumaCifras(n) { var s = 0; String(Math.abs(n)).split('').forEach(function (c) { s += +c; }); return s; }
  /** Reduce a una cifra; con maestros=true conserva 11, 22 y 33. */
  function reducir(n, maestros) { while (n > 9 && !(maestros && (n === 11 || n === 22 || n === 33))) n = sumaCifras(n); return n; }
  function limpiar(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z\s'-]/g, ' ').replace(/['-]/g, ' ').trim(); }
  /** La Y cuenta como vocal cuando no tiene otra vocal al lado (Betty), y como consonante cuando sí (Yolanda). */
  function esVocal(pal, i) {
    var c = pal[i];
    if (VOCAL[c]) return true;
    if (c !== 'y') return false;
    return !VOCAL[pal[i - 1]] && !VOCAL[pal[i + 1]];
  }
  function numerologia(nombre, fechaYmd, hoyYmd) {
    var f = String(fechaYmd).split('-').map(Number), hoy = String(hoyYmd).split('-').map(Number);
    var palabras = limpiar(nombre).split(/\s+/).filter(Boolean), exp = 0, alma = 0, pers = 0, letras = 0;
    palabras.forEach(function (pal) {
      var t = 0, v = 0, k = 0;
      for (var i = 0; i < pal.length; i++) { var x = LETRA[pal[i]] || 0; t += x; letras++; if (esVocal(pal, i)) v += x; else k += x; }
      exp += reducir(t, true); alma += reducir(v, true); pers += reducir(k, true);
    });
    var camino = reducir(reducir(f[0], true) + reducir(f[1], true) + reducir(f[2], true), true);
    var anioP = reducir(reducir(f[1]) + reducir(f[2]) + reducir(hoy[0])), mesP = reducir(anioP + hoy[1]), diaP = reducir(mesP + hoy[2]);
    return {
      nombreUsado: palabras.map(cap).join(' '), palabras: palabras.length, letras: letras,
      camino: camino, expresion: letras ? reducir(exp, true) : null, alma: letras ? reducir(alma, true) : null, personalidad: letras ? reducir(pers, true) : null,
      dia: reducir(f[2], true), anioPersonal: anioP, mesPersonal: mesP, diaPersonal: diaP, anio: hoy[0]
    };
  }

  return { sinastria: sinastria, revolucionSolar: revolucionSolar, numerologia: numerologia, reducir: reducir, NUM: NUM, ANIO: ANIO, NOMBRE: NOMBRE };
});
