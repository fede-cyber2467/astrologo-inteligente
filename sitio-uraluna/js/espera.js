/* Lista de espera: anota el correo para avisar el día del lanzamiento. */
(function () {
  var SERVIDOR = 'https://mptlqsvtlhxhpuhvbicw.supabase.co';
  var CLAVE_PUBLICA = 'sb_publishable_KLeNNdTzX8-DzVc047QV_w_CmD4t97I'; // clave pública, la misma que usa la app
  var form = document.getElementById('espera');
  if (!form) return;
  var estado = document.getElementById('espera-estado'), boton = form.querySelector('button'), campo = form.elements.correo;

  function decir(texto, clase) { estado.textContent = texto; estado.className = 'espera-nota' + (clase ? ' ' + clase : ''); }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var correo = campo.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo)) { decir('Revisa el correo: no parece válido.', 'mal'); campo.focus(); return; }
    boton.disabled = true; decir('Anotando…');
    fetch(SERVIDOR + '/functions/v1/lista-espera', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: CLAVE_PUBLICA, Authorization: 'Bearer ' + CLAVE_PUBLICA },
      body: JSON.stringify({ correo: correo, origen: 'sitio', sitio_web: form.elements.sitio_web.value })
    }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error((j && j.error) || 'Error'); }); })
      .then(function () { form.querySelector('.espera-fila').hidden = true; decir('Listo. Te escribimos el día que salga.', 'bien'); })
      .catch(function (err) { boton.disabled = false; decir(/válido/.test(err.message) ? err.message : 'No pudimos anotarte. Prueba de nuevo en un rato.', 'mal'); });
  });
})();
