/* La voz de cada astrólogo, con Google Cloud Text-to-Speech. Con cuenta, el audio lo genera el servidor.
   Si hay una clave de Google propia (invitación), queda solo en este dispositivo y viaja únicamente a texttospeech.googleapis.com. */
(function () {
  'use strict';
  var A = window.App, BASE = 'https://texttospeech.googleapis.com/';
  var TIPOS = [
    { id: 'wavenet', n: 'WaveNet (la más económica)', re: /Wavenet/i, precio: 4 },
    { id: 'standard', n: 'Standard (básica)', re: /Standard/i, precio: 4 },
    { id: 'neural2', n: 'Neural2', re: /Neural2/i, precio: 16 },
    { id: 'chirp', n: 'Chirp 3 HD', re: /Chirp3-HD/i, precio: 30 },
    { id: 'gemini31', n: 'Gemini 3.1 Flash TTS (la del probador de Google)', modelo: 'gemini-3.1-flash-tts-preview' },
    { id: 'gemini25', n: 'Gemini 2.5 Flash TTS', modelo: 'gemini-2.5-flash-tts' }
  ];
  var sonando = null;
  /* Voz por defecto de cada astrólogo (WaveNet, español latino) */
  var DEFECTO = {
    augusto: { tipo: 'wavenet', voz: 'es-US-Wavenet-B', lang: 'es-US', pitch: -3, rate: 0.96 },
    alma: { tipo: 'wavenet', voz: 'es-US-Wavenet-A', lang: 'es-US', pitch: -1, rate: 0.95 },
    tomas: { tipo: 'wavenet', voz: 'es-US-Wavenet-C', lang: 'es-US', pitch: 0, rate: 1.06 },
    bruno: { tipo: 'wavenet', voz: 'es-US-Wavenet-B', lang: 'es-US', pitch: 0.5, rate: 1 },
    vera: { tipo: 'wavenet', voz: 'es-US-Wavenet-A', lang: 'es-US', pitch: 1.5, rate: 0.97 }
  };
  function config(id) { return (A.leer('astro.voces', {}) || {})[id] || DEFECTO[id]; }
  function tipoDe(id) { return TIPOS.filter(function (x) { return x.id === id; })[0]; }
  function sintetizar(c, texto) {
    if (window.Cuenta && Cuenta.activa() && /Wavenet|Standard/.test(c.voz)) return Cuenta.llamar('voz', { texto: texto.slice(0, 4500), voz: c.voz, pitch: c.pitch, rate: c.rate }).then(function (j) { return 'data:audio/mpeg;base64,' + j.audio; });
    var x = tipoDe(c.tipo);
    function intento(cod) {
      var cuerpo = { input: { text: texto.slice(0, 4500) }, voice: { languageCode: c.lang, name: c.voz }, audioConfig: { audioEncoding: cod } };
      if (x.modelo) { cuerpo.voice.modelName = x.modelo; if (c.estilo) cuerpo.input.prompt = c.estilo; }
      else if (x.id !== 'chirp') { cuerpo.audioConfig.pitch = +c.pitch || 0; cuerpo.audioConfig.speakingRate = +c.rate || 1; }
      return pedir((x.modelo ? 'v1beta1' : 'v1') + '/text:synthesize', cuerpo).then(function (j) { return 'data:audio/' + (cod === 'MP3' ? 'mpeg' : 'wav') + ';base64,' + j.audioContent; });
    }
    return intento('MP3').catch(function (e) { if (x.modelo && /encod|MP3/i.test(e.message)) return intento('LINEAR16'); throw e; });
  }
  var finActual = null, turno = 0, reproductor = null, silencio = null;
  /* Los navegadores solo dejan sonar audio si hubo un toque reciente. Se usa un único reproductor y se lo
     "habilita" con un sonido mudo en el momento del toque; después la respuesta suena aunque llegue segundos más tarde. */
  function desbloquear() {
    try {
      if (!silencio) {
        var n = 400, b = new Uint8Array(44 + n), v = new DataView(b.buffer), txt = function (o, t) { for (var i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); };
        txt(0, 'RIFF'); v.setUint32(4, 36 + n, true); txt(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
        v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); txt(36, 'data'); v.setUint32(40, n, true);
        for (var i = 44; i < b.length; i++) b[i] = 128;
        silencio = URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
      }
      reproductor = reproductor || new Audio();
      if (reproductor.paused) { reproductor.src = silencio; var p = reproductor.play(); if (p && p.catch) p.catch(function () { /* sin permiso todavía */ }); }
    } catch (e) { /* nada */ }
  }
  function callar() {
    turno++;
    if (reproductor) { reproductor.onended = null; reproductor.pause(); }
    sonando = null;
    if (finActual) { var f = finActual; finActual = null; f(); }
  }
  /** Lee un texto con la voz del astrólogo. La promesa se cumple cuando empieza a sonar; `fin` se llama al terminar o detenerse. */
  function hablar(per, texto, fin) {
    callar();
    var mio = turno;
    return sintetizar(config(per.id), texto).then(function (src) {
      if (mio !== turno) return; // se pidió otra cosa mientras cargaba
      reproductor = reproductor || new Audio();
      reproductor.pause(); reproductor.src = src; sonando = reproductor; finActual = fin || null;
      reproductor.onended = function () { if (mio === turno) { sonando = null; var f = finActual; finActual = null; if (f) f(); } };
      return reproductor.play();
    });
  }

  function pedir(ruta, cuerpo) {
    var clave = A.leer('astro.gclave', '');
    return fetch(BASE + ruta, { method: cuerpo ? 'POST' : 'GET', headers: { 'X-Goog-Api-Key': clave, 'Content-Type': 'application/json' }, body: cuerpo ? JSON.stringify(cuerpo) : undefined })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error((j.error && j.error.message) || ('Error ' + r.status)); return j; }); });
  }

  window.Voces = { hablar: hablar, callar: callar, desbloquear: desbloquear, disponible: function () { return !!A.leer('astro.gclave', '') || !!(window.Cuenta && Cuenta.activa()); }, config: config };
})();
