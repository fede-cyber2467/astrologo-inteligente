/* Pestaña Amor: el clima de amor del día, la pregunta al oráculo y los mejores días del mes.
   Todo se calcula en el dispositivo con las mismas reglas de "Elegir momento"; no usa IA ni gasta consultas.
   El oráculo responde sobre el momento (si conviene hoy, o cuándo), nunca sobre lo que siente o hará otra persona. */
(function () {
  'use strict';
  var M = Motor, R = Reglas, T = Textos, A = window.App, DIA = 86400000, BUENO = 62;
  var PREGUNTAS = [
    { id: 'escribir', q: '¿Le escribo?', acc: 'conversacion', que: 'escribirle' },
    { id: 'hablar', q: '¿Hablamos de lo nuestro?', acc: 'conversacion', que: 'tener esa charla' },
    { id: 'declarar', q: '¿Me declaro?', acc: 'propuesta', que: 'decir lo que sientes' },
    { id: 'cita', q: '¿Propongo una cita?', acc: 'propuesta', que: 'proponer esa cita' },
    { id: 'soltar', q: '¿Es momento de soltar?', acc: 'cerrar', que: 'cerrar esa historia' }
  ];
  var cache = {}, estado = { preg: null, dia: null };

  function fF(d, o) { return new Intl.DateTimeFormat('es-AR', Object.assign({ timeZone: A.lugar().zona }, o)).format(d); }
  function minus(t) { return /^(Júpiter|Venus|Marte|Saturno|Mercurio|Luna|Sol)\b/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1); }
  function cap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function cuando(d, hoy) {
    var n = Math.round((+A.inicioDia(d) - +hoy) / DIA);
    return n <= 0 ? 'hoy' : n === 1 ? 'mañana' : 'el ' + fF(d, { weekday: 'long', day: 'numeric' }).replace(',', '');
  }
  function franja(v) { return 'de ' + A.fHora(v.inicio) + ' a ' + A.fHora(v.fin); }

  /** Puntajes de los próximos `dias` días para una acción, de 8 a 22. Se guardan mientras no cambie la carta ni el día. */
  function clave(acc, dias) { var l = A.lugar(); return [A.est.perfil.id || A.est.perfil.nombre, A.ymd(A.inicioDia(new Date())), l.lat, l.lon, acc, dias].join('|'); }
  function muestras(acc, dias, paso) {
    var l = A.lugar(), hoy = A.inicioDia(new Date()), k = clave(acc, dias);
    if (!cache[k]) cache[k] = R.escanear({ desde: hoy, hasta: new Date(+hoy + dias * DIA - 1), lat: l.lat, lon: l.lon, accion: acc, natal: A.est.natal, pasoMin: paso, zona: l.zona, horaMin: 8, horaMax: 22 });
    var ahora = Date.now() - paso * 60000;
    return cache[k].filter(function (m) { return m.t >= ahora; });
  }
  function mejor(ms, paso) { return ms.length ? R.ventanas(ms, paso, 1)[0] : null; }
  function motivos(v, acc) {
    var l = A.lugar(), r = R.puntuar(v.pico, l.lat, l.lon, R.ACC[acc], A.est.natal, {});
    return T.resumenLlano(r.factores);
  }

  /* ---------- clima de amor del día ---------- */
  function htmlClima(hoy) {
    var ms = muestras('propuesta', 30, 30), fin = +hoy + DIA, deHoy = ms.filter(function (m) { return m.t < fin; }), que = 'hoy';
    if (!deHoy.length) { deHoy = ms.filter(function (m) { return m.t < fin + DIA; }); que = 'mañana'; }
    var v = mejor(deHoy, 30); if (!v) return '';
    var p = v.puntaje, cls = p >= BUENO ? 'bien' : p >= 45 ? 'medio' : 'mal', mt = motivos(v, 'propuesta');
    var titulo = p >= 75 ? 'Día muy favorable para el amor' : p >= BUENO ? 'Buen día para el amor' : p >= 45 ? 'Día tranquilo en el amor' : 'Día para ir con cuidado en el amor';
    var texto = p >= BUENO ? 'Tu mejor rato para acercarte, proponer o decir algo importante es ' + franja(v) + '.'
      : p >= 45 ? 'Nada empuja ni frena demasiado. Si quieres dar un paso, el rato más amable es ' + franja(v) + '.'
        : 'No es el día para definiciones ni conversaciones difíciles. Mejor escuchar que proponer.';
    return '<div class="tarjeta clima"><div class="etq">Tu clima de amor de ' + que + '</div><div class="tono-gral ' + cls + '"><i></i>' + R.etiqueta(p) + '</div>' +
      '<h2 class="' + (p >= BUENO ? 'bueno' : p < 45 ? 'exig' : '') + '" style="text-align:center">' + (que === 'mañana' ? titulo.replace('Día', 'Mañana, día') : titulo) + '</h2><p>' + texto + '</p>' +
      (mt.favor.length ? '<p><b>A favor:</b> ' + A.h(minus(mt.favor[0])) + '.</p>' : '') + (mt.contra.length ? '<p><b>A tener en cuenta:</b> ' + A.h(minus(mt.contra[0])) + '.</p>' : '') + '</div>';
  }

  /* ---------- la pregunta al oráculo ---------- */
  /** Con el plan gratis, una pregunta por día; volver a ver la misma no cuenta. */
  function puedePreguntar(id, hoy) {
    if (A.esPago()) return true;
    var u = A.leer('astro.oraculo', null), k = A.ymd(hoy);
    if (u && u.dia === k) return u.id === id;
    A.guardar('astro.oraculo', { dia: k, id: id });
    return true;
  }
  function veredicto(pr, hoy) {
    var ms = muestras(pr.acc, 7, 15), fin = +hoy + DIA;
    var vHoy = mejor(ms.filter(function (m) { return m.t < fin; }), 15), v7 = mejor(ms, 15);
    if (!v7) return null;
    // "Sí, hoy" solo si hoy es de lo mejor de la semana; si hay un día claramente mejor, se dice
    if (vHoy && vHoy.puntaje >= 75 && vHoy.puntaje >= v7.puntaje - 8) return { cls: 'bien', titulo: 'Sí, hoy', v: vHoy, texto: 'Es buen momento para ' + pr.que + ': ' + franja(vHoy) + '.' };
    var mejorDia = cuando(v7.inicio, hoy);
    if (vHoy && vHoy.puntaje >= BUENO) return { cls: 'medio', titulo: 'Hoy se puede, pero ' + mejorDia + ' es mejor', v: v7, hoy: vHoy,
      texto: 'Si lo haces hoy, que sea ' + franja(vHoy) + '. El mejor momento de la semana para ' + pr.que + ' es ' + mejorDia + ', ' + franja(v7) + '.' };
    if (v7.puntaje >= BUENO) return { cls: 'medio', titulo: ('Mejor espera a ' + mejorDia).replace('a el ', 'al '), v: v7, hoy: vHoy,
      texto: 'Hoy el cielo no acompaña. El mejor momento de la semana para ' + pr.que + ' es ' + mejorDia + ', ' + franja(v7) + '.' };
    return { cls: 'mal', titulo: 'Todavía no', v: v7, hoy: vHoy,
      texto: 'Esta semana no hay un buen momento para ' + pr.que + '. Si no puedes esperar, lo mejor disponible es ' + mejorDia + ', ' + franja(v7) + '.' };
  }
  function htmlRespuesta(hoy) {
    var pr = PREGUNTAS.filter(function (x) { return x.id === estado.preg; })[0]; if (!pr) return '';
    if (!puedePreguntar(pr.id, hoy)) return '<div class="vent candado" style="border:0"><p><b>Hoy ya hiciste tu pregunta al oráculo.</b> Mañana puedes hacer otra.</p><p class="nota">Con el plan completo puedes preguntar todas las veces que quieras.</p></div>';
    var r = veredicto(pr, hoy);
    if (!r) return '<p class="suave">Por hoy ya no queda horario para evaluar. Vuelve a preguntar mañana.</p>';
    var mt = motivos(r.v, pr.acc), frena = r.hoy ? motivos(r.hoy, pr.acc).contra[0] : null, per = A.persona();
    return '<div class="oraculo-resp"><p class="suave" style="margin-bottom:6px">' + A.h(pr.q) + '</p><div class="tono-gral ' + r.cls + '"><i></i>' + A.h(r.titulo) + '</div><p>' + A.h(r.texto) + '</p>' +
      (frena ? '<p><b>Qué frena hoy:</b> ' + A.h(minus(frena)) + '.</p>' : '') +
      (mt.favor.length ? '<p><b>' + (r.cls === 'bien' ? 'Por qué' : 'Qué ayuda ese día') + ':</b> ' + A.h(minus(mt.favor[0])) + '.</p>' : '') +
      (r.cls === 'bien' && mt.contra.length ? '<p><b>A tener en cuenta:</b> ' + A.h(minus(mt.contra[0])) + '.</p>' : '') +
      '<p><button type="button" class="sec" id="amProfundizar">Consultarlo con ' + A.h(per ? per.n : 'tu astrólogo') + '</button></p></div>';
  }

  /* ---------- mejores días del mes ---------- */
  function htmlMes(hoy) {
    var ms = muestras('propuesta', 30, 30), porDia = {}, orden = [];
    ms.forEach(function (m) { var k = A.ymd(new Date(m.t)); if (!porDia[k]) { porDia[k] = []; orden.push(k); } porDia[k].push(m); });
    var dias = orden.map(function (k) { return { k: k, v: mejor(porDia[k], 30) }; });
    var tope = dias.slice().sort(function (a, b) { return b.v.puntaje - a.v.puntaje; }).slice(0, 3).sort(function (a, b) { return a.k < b.k ? -1 : 1; });
    function fila(d) {
      return '<div class="vent"><b>' + cap(A.fDia(d.v.inicio)) + '</b>, ' + franja(d.v) +
        ' <span class="chip ' + (d.v.puntaje >= BUENO ? 'bien' : d.v.puntaje < 45 ? 'mal' : '') + '">' + R.etiqueta(d.v.puntaje) + ' · ' + d.v.puntaje + '</span>' +
        (function (mt) { return mt.favor.length ? '<div class="suave">' + A.h(mt.favor[0]) + '.</div>' : ''; })(motivos(d.v, 'propuesta')) + '</div>';
    }
    var elegido = dias.filter(function (d) { return d.k === estado.dia; })[0];
    return '<div class="tarjeta"><h2>Tus mejores días para el amor</h2><p class="suave">Los próximos 30 días, de 8 a 22. Sirven para una primera cita, una propuesta o una conversación que importa. Toca un día para ver su mejor horario.</p>' +
      '<div class="calor">' + dias.map(function (d) {
        var f = A.deYmd(d.k, 12), p = d.v.puntaje, x = Math.max(0, Math.min(1, (p - 20) / 60));
        return '<button type="button" data-dia="' + d.k + '" class="' + (estado.dia === d.k ? 'on' : '') + '" style="background:hsl(' + Math.round(x * 140) + ',62%,' + (58 + x * 6) + '%)" title="' + A.fDia(f) + '">' + fF(f, { weekday: 'short' }).slice(0, 2) + ' ' + +d.k.slice(8) + '<b>' + p + '</b></button>';
      }).join('') + '</div>' + (elegido ? fila(elegido) : '') +
      '<h3 style="margin-top:14px">Los tres mejores</h3>' + tope.map(fila).join('') +
      '<p class="nota">En «Elegir momento» puedes afinar fechas, horarios y otro tipo de decisiones.</p></div>';
  }

  function render(el) {
    // La primera vez del día hay que recorrer el mes entero: se avisa y se calcula enseguida, para no dejar la pantalla quieta
    if (!cache[clave('propuesta', 30)]) { el.innerHTML = '<div class="tarjeta centro"><p class="suave">Leyendo el cielo de este mes…</p></div>'; setTimeout(function () { muestras('propuesta', 30, 30); if (A.est.tab === 'amor') render(el); }, 30); return; }
    var hoy = A.inicioDia(new Date());
    el.innerHTML = htmlClima(hoy) +
      '<div class="tarjeta"><h2>Pregúntale al oráculo</h2><p class="suave">Elige tu pregunta. La respuesta sale de tu carta y del cielo de estos días' + (A.esPago() ? '.' : '. Con el plan gratis, una pregunta por día.') + '</p>' +
      '<div class="sugerencias" id="amPreg">' + PREGUNTAS.map(function (p) { return '<button type="button" data-preg="' + p.id + '"' + (estado.preg === p.id ? ' class="on"' : '') + '>' + p.q + '</button>'; }).join('') + '</div>' +
      '<div id="amResp" aria-live="polite">' + htmlRespuesta(hoy) + '</div>' +
      '<p class="nota" style="margin-top:14px">El oráculo lee el momento, no a la otra persona: te dice cuándo conviene dar el paso, no qué siente ni qué va a hacer alguien más.</p></div>' +
      htmlMes(hoy);
    el.querySelector('#amPreg').onclick = function (ev) { var b = ev.target.closest('[data-preg]'); if (b) { estado.preg = b.dataset.preg; render(el); } };
    el.querySelectorAll('[data-dia]').forEach(function (b) { b.onclick = function () { estado.dia = estado.dia === b.dataset.dia ? null : b.dataset.dia; render(el); }; });
    var pf = el.querySelector('#amProfundizar');
    if (pf) pf.onclick = function () {
      var pr = PREGUNTAS.filter(function (x) { return x.id === estado.preg; })[0];
      A.mostrar('inicio'); window.scrollTo(0, 0);
      var t = document.querySelector('#cTxt'); if (t && pr) { t.value = pr.q; t.focus(); }
    };
  }

  window.Amor = { render: render, veredicto: veredicto, PREGUNTAS: PREGUNTAS };
})();
