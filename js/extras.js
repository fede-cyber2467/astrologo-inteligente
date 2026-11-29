/* Pantallas del plan completo: compatibilidad entre dos cartas (sinastría), revolución solar y numerología.
   El cálculo vive en calculos.js; acá se arma el texto en lenguaje llano y se muestra. */
(function () {
  'use strict';
  var M = Motor, T = Textos, C = Calculos, A = window.App, S = M.SIGNOS, DIA = 86400000;
  var h = A.h;
  function gr(x) { return (Math.round(x * 10) / 10).toString().replace('.', ','); }
  function minus(t) { return t.charAt(0).toLowerCase() + t.slice(1); }

  /** Tarjeta que reemplaza a la función cuando la persona no tiene el plan completo. */
  function candado(titulo, que) {
    var conCuenta = !!(window.Cuenta && Cuenta.activa());
    return '<div class="tarjeta candado"><h3>' + titulo + '</h3><p>' + que + '</p><p class="nota"><b>Disponible en el plan completo.</b>' +
      (conCuenta ? '' : ' Si ya lo tienes, entra con tu correo desde Inicio, en «Modo inteligente».') + '</p></div>';
  }

  /* ======================= COMPATIBILIDAD ======================= */
  var vinc = { otro: null, tipo: 'pareja' };
  var TIPOS = [['pareja', 'Pareja'], ['cercano', 'Amistad o familia'], ['trabajo', 'Trabajo']];
  var RESUMEN = {
    'Vínculo muy afín': 'tienen mucho a favor: hay facilidad de base para entenderse.',
    'Vínculo afín': 'se llevan bien en lo principal, con algunos puntos para cuidar.',
    'Vínculo mixto': 'muestran tanto a favor como para trabajar: el vínculo depende de cómo manejen las diferencias.',
    'Vínculo desafiante': 'marcan más roces que facilidades. No es una sentencia: indica dónde va a hacer falta más paciencia y acuerdos claros.'
  };
  function otros() { return A.personas(); }
  /** Datos de compatibilidad con otra carta guardada. `quien` es el perfil; devuelve null si no hay con quién comparar. */
  function compatibilidad(quien, tipo) {
    var yo = A.est.perfil, s = C.sinastria(A.est.natal, A.cartaDe(quien).natal, { nombreA: yo.nombre, nombreB: quien.nombre, tipo: tipo });
    s.resumen = 'Las cartas de ' + yo.nombre + ' y ' + quien.nombre + ' ' + RESUMEN[s.tono.txt];
    s.casasTexto = s.casasDeBenA.map(function (x) { return (x.n === 'Luna' ? 'La ' : 'El ') + x.n + ' de ' + quien.nombre + ' cae en tu zona de ' + minus(T.AREA[x.casa].corto === 'Tú' ? 'lo personal' : T.AREA[x.casa].corto) + '.'; });
    return s;
  }
  function renderVinculos() {
    var el = document.querySelector('#tab-vinculos'), yo = A.est.perfil, lista = otros();
    var intro = '<div class="tarjeta"><h2>Compatibilidad</h2><p class="suave">Compara tu carta con la de otra persona: pareja, amistad, familia o trabajo.</p>';
    if (!A.esPago()) { el.innerHTML = candado('Compatibilidad entre dos cartas', 'Superpone tu carta con la de otra persona y te dice, en palabras simples, dónde fluye el vínculo y dónde pide trabajo.'); return; }
    if (!lista.length) {
      el.innerHTML = intro + '<p>Para empezar, agrega a la otra persona con su fecha, hora y lugar de nacimiento. Queda guardada aquí, solo para comparar con tu carta.</p><p><button id="vAgregar" type="button">Agregar persona</button></p></div>';
      el.querySelector('#vAgregar').onclick = function () { A.abrirPersona(null); };
      return;
    }
    var quien = lista.filter(function (p) { return p.id === vinc.otro; })[0] || lista[0];
    vinc.otro = quien.id;
    var s = compatibilidad(quien, vinc.tipo);
    el.innerHTML = intro +
      '<div class="fila"><label>La carta de ' + h(yo.nombre) + ' con<select id="vOtro">' + lista.map(function (p) { return '<option value="' + p.id + '"' + (p.id === quien.id ? ' selected' : '') + '>' + h(p.nombre) + '</option>'; }).join('') + '</select></label>' +
      '<label>Tipo de vínculo<select id="vTipo">' + TIPOS.map(function (t) { return '<option value="' + t[0] + '"' + (t[0] === vinc.tipo ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('') + '</select></label></div>' +
      '<p><button class="sec" id="vEditar" type="button">Editar o quitar a ' + h(quien.nombre) + '</button> ' + (lista.length < A.MAX_PERSONAS ? '<button class="sec" id="vAgregar" type="button">Agregar persona</button>' : '') + '</p></div>' +
      '<div class="tarjeta clima"><div class="tono-gral ' + s.tono.cls + '"><i></i>' + s.tono.txt + '</div><p>' + h(s.resumen) + '</p>' +
      (s.une ? '<p><b>Lo que más los une:</b> ' + h(minus(s.une.frase)) + '</p>' : '') + (s.pide ? '<p><b>Lo que más trabajo les pide:</b> ' + h(minus(s.pide.frase)) + '</p>' : '') + '</div>' +
      '<div class="grilla">' + s.areas.map(function (a) { return '<div class="tarjeta"><h3>' + a.nombre + ' <span class="chip ' + a.cls + '">' + a.etiqueta + '</span></h3><p>' + h(a.texto) + '</p></div>'; }).join('') + '</div>' +
      '<details class="tarjeta plegable"><summary>Ver el detalle técnico</summary>' +
      '<p class="suave">Contactos entre las dos cartas (sinastría), del más fuerte al más débil. El signo indica si suma o resta.</p><ul class="lista">' +
      s.contactos.slice(0, 14).map(function (x) { return '<li><span class="' + (x.puntos >= 0 ? 'pos' : 'neg') + '">' + (x.puntos >= 0 ? '+' : '−') + '</span> ' + x.na + ' de ' + h(yo.nombre) + ' en ' + x.asp.n + ' con ' + x.nb + ' de ' + h(quien.nombre) + ' <span class="suave">(orbe ' + gr(x.orbe) + '°)</span></li>'; }).join('') +
      '</ul><p class="suave">' + s.casasTexto.map(h).join(' ') + '</p></details>' +
      '<p class="nota">La compatibilidad astrológica muestra facilidades y desafíos: ninguna carta garantiza ni impide un vínculo. Si alguna hora de nacimiento es aproximada, los contactos con el Ascendente pueden no ser exactos.</p>';
    el.querySelector('#vOtro').onchange = function () { vinc.otro = this.value; renderVinculos(); };
    el.querySelector('#vEditar').onclick = function () { A.abrirPersona(quien); };
    if (el.querySelector('#vAgregar')) el.querySelector('#vAgregar').onclick = function () { A.abrirPersona(null); };
    el.querySelector('#vTipo').onchange = function () { vinc.tipo = this.value; renderVinculos(); };
  }

  /* ======================= REVOLUCIÓN SOLAR ======================= */
  var rs = { proxima: false };
  /** Datos y texto llano de la revolución solar vigente (o la próxima). */
  function revolucion(proxima) {
    var e = A.est, l = A.lugar(), hoy = new Date();
    var r = C.revolucionSolar(e.natal, e.nac, hoy, l.lat, l.lon);
    if (proxima) r = C.revolucionSolar(e.natal, e.nac, new Date(+r.fin + DIA), l.lat, l.lon);
    var futura = r.inicio > hoy;
    r.parrafos = [
      'Tu año solar ' + (futura ? 'empieza' : 'empezó') + ' el ' + A.fDiaHora(r.inicio) + ' (hora de ' + l.nombre + '), cuando el Sol ' + (futura ? 'vuelve' : 'volvió') + ' al punto exacto donde estaba al nacer. La carta de ese instante marca el tono hasta tu siguiente cumpleaños.',
      'El foco del año está en ' + T.AREA[r.solCasa].det + '.',
      'Lo encaras de manera ' + T.ESTILO[r.ascSigno] + ' (Ascendente del año en ' + S[r.ascSigno].n + '), y eso activa en tu carta natal ' + T.AREA[r.ascCasaNatal].det + '.',
      'En lo emocional, el año pasa por ' + T.AREA[r.lunaCasa].det + ' (Luna del año en ' + S[r.lunaSigno].n + ').',
      'El planeta que conduce el año es ' + M.P[r.regente].n + ', ubicado en la zona de ' + T.AREA[r.regenteCasa].det + (r.regenteRetro ? '. Está retrógrado: los avances vienen con revisiones y vueltas atrás' : '') + '.'
    ];
    if (r.angulares.length) r.parrafos.push('Con más peso este año: ' + r.angulares.map(function (x) { return x.n + ' (' + minus(T.AREA[x.casa].corto === 'Tú' ? 'lo personal' : T.AREA[x.casa].corto) + ')'; }).join(', ') + '.');
    r.titulo = 'Año solar del ' + A.fConAnio(r.inicio) + ' al ' + A.fConAnio(r.fin);
    return r;
  }
  function htmlRevolucion() {
    if (!A.esPago()) return candado('Tu revolución solar', 'La carta del momento exacto en que el Sol vuelve a donde estaba cuando naciste: el tema de tu año, de cumpleaños a cumpleaños.');
    var r = revolucion(rs.proxima), c = r.carta;
    return '<div class="tarjeta" id="rsTarjeta"><h3>Tu revolución solar</h3><p class="suave">' + r.titulo + '</p>' + r.parrafos.map(function (p) { return '<p>' + h(p) + '</p>'; }).join('') +
      '<p><button class="sec" id="rsOtra" type="button">' + (rs.proxima ? 'Ver el año solar actual' : 'Ver el año solar que viene') + '</button></p>' +
      '<details class="plegable"><summary>Ver las posiciones de la carta del año</summary><p class="suave">Levantada en ' + h(A.lugar().nombre) + ', donde vives ahora. Ascendente ' + M.fmtLon(c.asc) + ' · Medio Cielo ' + M.fmtLon(c.mc) + '</p>' + A.tablaPos(c, true) + '</details></div>';
  }
  function enlazarRevolucion(redibujar) { var b = document.querySelector('#rsOtra'); if (b) b.onclick = function () { rs.proxima = !rs.proxima; redibujar(); }; }

  /* ======================= NUMEROLOGÍA ======================= */
  function numeros() {
    var p = A.est.perfil, n = C.numerologia(p.nombreCompleto || p.nombre, p.fecha, A.ymd(new Date()));
    n.conNombreCompleto = !!p.nombreCompleto;
    function linea(titulo, num, que) { var x = C.NUM[num]; return { titulo: titulo, numero: num, nombre: x.n, texto: que + x.t + '.', desafio: x.d }; }
    n.lineas = [linea('Camino de vida', n.camino, 'Lo que viniste a recorrer: ')];
    if (n.letras) n.lineas.push(linea('Expresión', n.expresion, 'Cómo te muestras y qué talentos traes: '), linea('Alma', n.alma, 'Lo que te mueve por dentro: '), linea('Personalidad', n.personalidad, 'La primera impresión que das: '));
    n.anioTexto = 'Tu año personal ' + n.anio + ' es un ' + n.anioPersonal + ': ' + C.ANIO[n.anioPersonal] + '. Este mes vibra en ' + n.mesPersonal + ' (' + C.ANIO[n.mesPersonal].split(':')[0] + ').';
    return n;
  }
  function htmlNumerologia() {
    if (!A.esPago()) return candado('Tus números', 'Numerología calculada con tu fecha y tu nombre de nacimiento: camino de vida, expresión, alma, personalidad y tu año personal.');
    var n = numeros(), cv = n.lineas[0];
    return '<div class="tarjeta"><h3>Tus números</h3>' +
      n.lineas.map(function (l) { return '<p><b>' + l.titulo + ' ' + l.numero + '</b> · ' + h(l.nombre) + '. ' + h(l.texto) + '</p>'; }).join('') +
      '<p><b>Tu desafío:</b> ' + h(cv.desafio) + '.</p><p>' + h(n.anioTexto) + '</p>' +
      (n.conNombreCompleto ? '' : '<p class="nota">Los números del nombre están calculados con «' + h(n.nombreUsado) + '». Para que sean fieles, agrega tu nombre completo de nacimiento con el botón Editar.</p>') +
      '<details class="plegable"><summary>Ver cómo se calcula</summary><p class="suave">Numerología pitagórica. El camino de vida suma el día, el mes y el año de nacimiento y reduce el resultado a una cifra, conservando los números maestros 11, 22 y 33. ' +
      'La expresión suma todas las letras del nombre completo (A=1, B=2… I=9, J=1…); el alma usa solo las vocales y la personalidad solo las consonantes. El año personal suma tu día y tu mes de nacimiento con el año en curso, y cambia cada 1 de enero.</p>' +
      '<p class="suave">La numerología es una tradición simbólica, igual que la astrología: sirve para pensarte, no para predecir.</p></details></div>';
  }

  window.Extras = { renderVinculos: renderVinculos, htmlRevolucion: htmlRevolucion, enlazarRevolucion: enlazarRevolucion, htmlNumerologia: htmlNumerologia,
    elegir: function (id) { vinc.otro = id; }, compatibilidad: compatibilidad, revolucion: revolucion, numeros: numeros, otros: otros };
})();
