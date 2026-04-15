/**
 * AlfaTech — ícones vetoriais (SVG, sem emojis)
 */
(function () {
  var NS = ' xmlns="http://www.w3.org/2000/svg"';

  function abrir(cls, inner, extraAttrs) {
    return (
      '<svg class="ico ' + (cls || '') + '"' +
      NS +
      ' viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" ' +
      (extraAttrs || '') +
      '>' +
      inner +
      '</svg>'
    );
  }

  var paths = {
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    backpack:
      '<path d="M4 20V10a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10"/><path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/><path d="M8 12h4"/><path d="M16 12h.01"/>',
    chalkboard:
      '<rect width="20" height="14" x="2" y="3" rx="2"/><path d="M12 21v-4"/><path d="M7 21h10"/>',
    play: '<polygon points="6 3 20 12 6 21 6 3"/>',
    trophy:
      '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
    chart:
      '<path d="M3 3v18h18"/><line x1="7" x2="7" y1="18" y2="11"/><line x1="12" x2="12" y1="18" y2="8"/><line x1="17" x2="17" y1="18" y2="13"/>',
    users:
      '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
    menu: '<line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/>',
    blocos:
      '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
    pencil:
      '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/>',
    fileLines:
      '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><line x1="10" y1="9" x2="8" y2="9"/>',
    sparkles:
      '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3Z"/><path d="M5 3v2"/><path d="M19 19v2"/><path d="M3 5h2"/><path d="M19 17h2"/>',
    star:
      '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.86L12 17.77 5.82 21 7 14.14 2 9.27l6.91-1.01L12 2z"/>',
    award:
      '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>',
    medal:
      '<path d="M7.21 15 2.66 7.14a2 2 0 0 1 .13-2.2L4.4 2.8A2 2 0 0 1 6 2h12a2 2 0 0 1 1.6.8l1.6 2.14a2 2 0 0 1 .14 2.2L16.79 15"/><path d="M11 12 5.12 2.2"/><path d="m13 12 5.88-9.8"/><path d="M8 7h8"/><circle cx="12" cy="17" r="5"/>',
    crown:
      '<path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14"/>',
    bookMarked: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><polyline points="10 2 10 10 13 7 16 10 16 2"/>',
    gradCap:
      '<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
  };

  function svg(nome, cls) {
    var inner = paths[nome];
    if (!inner) return '';
    return abrir(cls || '', inner);
  }

  function htmlCoracao() {
    return (
      '<svg class="ico ico-vida"' +
      NS +
      ' viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
      '<path fill="currentColor" stroke="none" d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>' +
      '</svg>'
    );
  }

  function htmlVidas(n) {
    var c = Math.max(0, parseInt(String(n), 10) || 0);
    var partes = [];
    for (var i = 0; i < c; i++) partes.push(htmlCoracao());
    return '<span class="jogo-vidas-inner">' + partes.join('') + '</span>';
  }

  function celebracao(cls) {
    return abrir('ico-celebracao ' + (cls || ''), paths.sparkles);
  }

  function hidratarMarcados() {
    document.querySelectorAll('[data-ico]').forEach(function (el) {
      var nome = el.getAttribute('data-ico');
      if (!nome) return;
      var extra = el.getAttribute('data-ico-class') || '';
      el.innerHTML = svg(nome, extra);
    });
  }

  window.AlfaTechIcones = {
    svg: svg,
    htmlVidas: htmlVidas,
    htmlCelebracao: celebracao,
    hidratarMarcados: hidratarMarcados,
  };
})();
