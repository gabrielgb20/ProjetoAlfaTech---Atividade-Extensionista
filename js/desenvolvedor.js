/**
 * AlfaTech — crédito do desenvolvedor (fonte única para o rodapé).
 */
(function () {
  var CREDITO = {
    nome: 'Gabriel Matheus Rodrigues Vieira',
    meta: 'CST em Análise e Desenvolvimento de Sistemas · UNINTER · Atividade Extensionista II',
  };

  if (typeof window !== 'undefined') {
    window.ALFATECH_CREDITO = CREDITO;
  }

  function injetarRodape() {
    if (document.getElementById('alfatech-rodape-injetado')) return;
    var f = document.createElement('footer');
    f.id = 'alfatech-rodape-injetado';
    f.className = 'rodape-desenvolvedor';
    f.setAttribute('role', 'contentinfo');
    f.innerHTML =
      '<p><span class="rodape-desenvolvedor-nome"></span></p>' +
      '<p class="rodape-desenvolvedor-meta"></p>';
    f.querySelector('.rodape-desenvolvedor-nome').textContent = CREDITO.nome;
    f.querySelector('.rodape-desenvolvedor-meta').textContent = CREDITO.meta;
    document.body.appendChild(f);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injetarRodape);
  } else {
    injetarRodape();
  }
})();
