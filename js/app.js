/**
 * AlfaTech - Sistema principal: login, roteamento de telas, persistência e relatórios.
 * Eventos delegados em #app + inicialização após DOM pronto.
 */

(function () {
  const DADOS = window.DADOS_ALFATECH || {};
  const Jogos = window.JogosAlfaTech;
  const Banco = window.AlfaTechBanco;
  const Icones = window.AlfaTechIcones;

  /** Navegação multipágina (caminhos relativos à pasta do site). */
  const ROTAS = {
    login: 'index.html',
    alunoMenu: 'aluno/index.html',
    alunoAtiv: 'aluno/atividades.html',
    alunoConq: 'aluno/conquistas.html',
    alunoRel: 'aluno/relatorio.html',
    jogo: 'jogo/index.html',
    profMenu: 'professor/index.html',
    profVisao: 'professor/visao.html',
    profDesempenho: 'professor/desempenho.html',
    profAta: 'professor/ata.html',
  };

  /** Ordem sugerida na sequência pós-acerto (mesma ordem da lista de atividades). */
  const ORDEM_JOGOS = ['formar-palavra', 'completar-silaba', 'ordenar-palavras'];

  const TITULO_JOGO_CURTO = {
    'formar-palavra': 'Formar a palavra',
    'completar-silaba': 'Completar a sílaba',
    'ordenar-palavras': 'Ordenar a frase',
  };

  function proximoJogoNaSequencia(jogoAtual) {
    const i = ORDEM_JOGOS.indexOf(jogoAtual);
    if (i === -1 || i >= ORDEM_JOGOS.length - 1) return null;
    return ORDEM_JOGOS[i + 1];
  }

  function irParaJogoComParam(jogoId) {
    irPara(ROTAS.jogo + '?jogo=' + encodeURIComponent(jogoId));
  }

  function rotulosTransicaoJogo(jogoAtual) {
    const prox = proximoJogoNaSequencia(jogoAtual);
    const tituloProx = prox ? TITULO_JOGO_CURTO[prox] || prox : '';
    return {
      textoBtnProxima: prox
        ? 'Continuar: ' + tituloProx
        : 'Concluir e voltar à lista',
      textoBtnVoltar: 'Voltar à lista de atividades',
    };
  }

  function prefixoRaizSite() {
    return document.body && document.body.getAttribute('data-alfatech-root') === '1' ? '../' : '';
  }

  function irPara(caminho) {
    const rel = String(caminho || '').replace(/^\//, '');
    window.location.href = prefixoRaizSite() + rel;
  }

  function exigirSessaoAluno() {
    const u = getUsuario();
    if (!u || u.tipo !== 'aluno') {
      irPara(ROTAS.login);
      return false;
    }
    return true;
  }

  function exigirSessaoProfessor() {
    const u = getUsuario();
    if (!u || u.tipo !== 'professor') {
      irPara(ROTAS.login);
      return false;
    }
    return true;
  }

  const STORAGE_KEY = 'alfatech_dados';
  const USER_KEY = 'alfatech_usuario';
  const REMEMBER_KEY = 'alfatech_lembrar';
  const ATA_RASCUNHO_KEY = 'alfatech_ata_rascunho';

  const MAX_NOME = 80;
  const MAX_TURMA = 48;

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function sanitizarTexto(str, max) {
    return String(str || '')
      .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f<>]/g, '')
      .trim()
      .slice(0, max);
  }

  function sanitizarNome(str) {
    return String(sanitizarTexto(str, MAX_NOME))
      .replace(/\s+/g, ' ')
      .trim();
  }

  function normalizarTextoBusca(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();
  }

  function sanitizarTurma(str) {
    return String(sanitizarTexto(str, MAX_TURMA))
      .replace(/\s+/g, ' ')
      .trim();
  }

  function csvEscape(val) {
    const t = String(val == null ? '' : val);
    if (/[",\n\r]/.test(t)) return '"' + t.replace(/"/g, '""') + '"';
    return t;
  }

  function baixarCsv(nomeArquivo, linhas) {
    const bom = '\ufeff';
    const corpo = linhas.map(function (linha) { return linha.map(csvEscape).join(';'); }).join('\r\n');
    const blob = new Blob([bom + corpo], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = nomeArquivo;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    URL.revokeObjectURL(a.href);
    a.remove();
  }

  function registrarServiceWorker() {
    if ('serviceWorker' in navigator) {
      var swUrl = prefixoRaizSite() + 'sw.js';
      navigator.serviceWorker.register(swUrl).catch(function () {});
    }
  }

  function getUsuario() {
    try {
      const s = localStorage.getItem(USER_KEY);
      return s ? JSON.parse(s) : null;
    } catch (_) {
      return null;
    }
  }

  function setUsuario(obj) {
    try {
      if (obj) localStorage.setItem(USER_KEY, JSON.stringify(obj));
      else localStorage.removeItem(USER_KEY);
    } catch (_) {}
  }

  function getDados() {
    try {
      const s = localStorage.getItem(STORAGE_KEY);
      return s ? JSON.parse(s) : {};
    } catch (_) {
      return {};
    }
  }

  function setDados(obj) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(obj));
    } catch (_) {}
  }

  function getIdUsuario() {
    const u = getUsuario();
    if (!u) return null;
    return (u.nome || '').trim().toLowerCase().replace(/\s+/g, '_') || 'visitante';
  }

  function getProgressoUsuario() {
    const id = getIdUsuario();
    if (!id) return null;
    const dados = getDados();
    if (!dados[id]) dados[id] = { atividades: {}, pontos: 0, nivel: 1, historico: [] };
    return dados[id];
  }

  function salvarProgresso(jogoId, pontosGanhos, concluido) {
    const id = getIdUsuario();
    const u = getUsuario();
    if (!id) return;
    const dados = getDados();
    if (!dados[id]) dados[id] = { atividades: {}, pontos: 0, nivel: 1, historico: [] };
    const p = dados[id];
    if (u) {
      p.nomeExibicao = u.nome;
      p.turma = u.turma || '';
    }
    if (!p.atividades[jogoId]) p.atividades[jogoId] = { concluicoes: 0, totalPontos: 0 };
    p.atividades[jogoId].concluicoes += concluido ? 1 : 0;
    p.atividades[jogoId].totalPontos += pontosGanhos || 0;
    p.pontos = (p.pontos || 0) + (pontosGanhos || 0);
    const pontosPorNivel = DADOS.pontosPorNivel || [0, 30, 80, 150, 250, 400];
    let nivel = 1;
    for (let i = pontosPorNivel.length - 1; i >= 0; i--) {
      if (p.pontos >= pontosPorNivel[i]) {
        nivel = i + 1;
        break;
      }
    }
    p.nivel = nivel;
    p.historico = p.historico || [];
    p.historico.push({
      data: new Date().toISOString().slice(0, 10),
      jogo: jogoId,
      pontos: pontosGanhos,
      concluido: !!concluido,
    });
    if (p.historico.length > 100) p.historico = p.historico.slice(-100);
    setDados(dados);
  }

  function totalAtividadesConcluidas() {
    const p = getProgressoUsuario();
    if (!p || !p.atividades) return 0;
    return Object.values(p.atividades).reduce(function (s, a) { return s + (a.concluicoes || 0); }, 0);
  }

  function getMedalhasDesbloqueadas() {
    const p = getProgressoUsuario();
    const pontos = (p && p.pontos) || 0;
    const nivel = (p && p.nivel) || 1;
    const totalAtiv = totalAtividadesConcluidas();
    const lista = DADOS.medalhas || [];
    return lista.map(function (m) {
      let desbloqueada = false;
      const c = m.criterio;
      if (c.tipo === 'atividades') desbloqueada = totalAtiv >= c.valor;
      else if (c.tipo === 'pontos') desbloqueada = pontos >= c.valor;
      else if (c.tipo === 'nivel') desbloqueada = nivel >= c.valor;
      return Object.assign({}, m, { desbloqueada: desbloqueada });
    });
  }

  const SEM_TURMA_VAL = '__sem_turma__';
  let filtroTurmaAtual = '';
  let filtroNomeBuscaDesempenho = '';
  let debounceNomeDesempenhoTimer = null;

  function getAlunosListaOrdenada() {
    const dados = getDados();
    const ids = Object.keys(dados).filter(function (id) {
      const p = dados[id];
      return p && (p.pontos > 0 || (p.atividades && Object.keys(p.atividades).length > 0));
    });
    ids.sort(function (a, b) {
      return (dados[b].pontos || 0) - (dados[a].pontos || 0);
    });
    return ids.map(function (id) {
      const p = dados[id];
      return {
        id: id,
        nome: p.nomeExibicao || id.replace(/_/g, ' '),
        turma: (p.turma || '').trim(),
        pontos: p.pontos || 0,
        nivel: p.nivel || 1,
        atividades: Object.values(p.atividades || {}).reduce(function (s, a) { return s + (a.concluicoes || 0); }, 0),
      };
    });
  }

  function popularFiltroTurma(selectId) {
    const sel = document.getElementById(selectId || 'filtro-turma-desempenho');
    if (!sel) return;
    const lista = getAlunosListaOrdenada();
    const turmasSet = {};
    lista.forEach(function (a) {
      const t = a.turma || '';
      turmasSet[t ? t : '(sem turma)'] = true;
    });
    const turmas = Object.keys(turmasSet).sort();
    const atual = filtroTurmaAtual;
    sel.innerHTML = '<option value="">Todas as turmas</option>' +
      turmas
        .map(function (t) {
          if (t === '(sem turma)') {
            return '<option value="' + SEM_TURMA_VAL + '">' + escapeHtml(t) + '</option>';
          }
          return '<option value="' + escapeHtml(t) + '">' + escapeHtml(t) + '</option>';
        })
        .join('');
    if ([].slice.call(sel.options).some(function (o) { return o.value === atual; })) sel.value = atual;
    else sel.value = '';
  }

  function getAlunosDetalheLista() {
    const dados = getDados();
    return getAlunosListaOrdenada().map(function (row) {
      const p = dados[row.id];
      const at = (p && p.atividades) || {};
      const f = (at['formar-palavra'] && at['formar-palavra'].concluicoes) || 0;
      const c = (at['completar-silaba'] && at['completar-silaba'].concluicoes) || 0;
      const o = (at['ordenar-palavras'] && at['ordenar-palavras'].concluicoes) || 0;
      return Object.assign({}, row, { formar: f, completar: c, ordenar: o, totalConcl: f + c + o });
    });
  }

  function filtrarPorTurmaDetalhe(lista) {
    const filtro = filtroTurmaAtual;
    if (filtro === SEM_TURMA_VAL) return lista.filter(function (a) { return !(a.turma || '').trim(); });
    if (filtro !== '') return lista.filter(function (a) { return (a.turma || '') === filtro; });
    return lista;
  }

  function aplicarFiltrosDesempenho(lista) {
    var base = filtrarPorTurmaDetalhe(lista);
    var q = normalizarTextoBusca(filtroNomeBuscaDesempenho);
    if (!q) return base;
    return base.filter(function (a) {
      return normalizarTextoBusca(a.nome).indexOf(q) !== -1;
    });
  }

  function atualizarMenuProfessorDash() {
    const u = getUsuario();
    const nomeEl = document.getElementById('nome-professor-dashboard');
    const escolaEl = document.getElementById('prof-escola-display');
    if (nomeEl && u) nomeEl.textContent = u.nome || 'Professor(a)';
    if (escolaEl && u) {
      const tr = (u.turma || '').trim();
      escolaEl.textContent = tr ? 'Turma de referência no login: ' + tr : 'Acompanhe o uso do AlfaTech neste aparelho.';
    }
  }

  function atualizarPainelProfessorKpis() {
    const lista = getAlunosDetalheLista();
    const n = lista.length;
    const turmas = {};
    let somaPontos = 0;
    let somaConcl = 0;
    lista.forEach(function (a) {
      const t = (a.turma || '').trim();
      turmas[t ? t : '(sem turma)'] = true;
      somaPontos += a.pontos || 0;
      somaConcl += a.totalConcl || 0;
    });
    const nt = Object.keys(turmas).length;
    const media = n ? Math.round(somaPontos / n) : 0;
    const set = function (id, v) {
      const el = document.getElementById(id);
      if (el) el.textContent = String(v);
    };
    set('prof-kpi-alunos', n);
    set('prof-kpi-turmas', nt);
    set('prof-kpi-media', media);
    set('prof-kpi-atividades', somaConcl);
    const ul = document.getElementById('prof-lista-destaque');
    if (ul) {
      const top = lista.slice(0, 5);
      ul.innerHTML =
        top
          .map(function (a, i) {
            return (
              '<li><span class="prof-destaque-pos">' +
              (i + 1) +
              '.</span> <strong>' +
              escapeHtml(a.nome) +
              '</strong> — ' +
              escapeHtml(a.turma || '—') +
              ' · <span class="prof-destaque-pts">' +
              a.pontos +
              ' pts</span></li>'
            );
          })
          .join('') ||
        '<li class="prof-lista-vazia">Ainda não há registros de jogo neste navegador.</li>';
    }
    atualizarGraficosProfessorVisaoLista(lista);
  }

  function atualizarTabelaDesempenho() {
    const tbody = document.getElementById('tabela-desempenho-corpo');
    if (!tbody) return;
    const lista = aplicarFiltrosDesempenho(getAlunosDetalheLista());
    if (lista.length === 0) {
      tbody.innerHTML =
        '<tr><td colspan="8" class="tabela-vazia">Nenhum aluno neste filtro. Ajuste a turma ou peça para um aluno jogar neste aparelho.</td></tr>';
      return;
    }
    tbody.innerHTML = lista
      .map(function (a) {
        return (
          '<tr><td>' +
          escapeHtml(a.nome) +
          '</td><td>' +
          escapeHtml(a.turma || '—') +
          '</td><td>' +
          a.nivel +
          '</td><td>' +
          a.pontos +
          '</td><td>' +
          a.formar +
          '</td><td>' +
          a.completar +
          '</td><td>' +
          a.ordenar +
          '</td><td>' +
          a.totalConcl +
          '</td></tr>'
        );
      })
      .join('');
  }

  function exportarDesempenhoCsvDetalhado() {
    const lista = aplicarFiltrosDesempenho(getAlunosDetalheLista());
    const linhas = [
      ['Nome', 'Turma', 'Nível', 'Pontos', 'Formar palavra (concl.)', 'Completar sílaba (concl.)', 'Ordenar frase (concl.)', 'Total conclusões'],
    ].concat(
      lista.map(function (a) {
        return [a.nome, a.turma || '', a.nivel, a.pontos, a.formar, a.completar, a.ordenar, a.totalConcl];
      })
    );
    const filtro = filtroTurmaAtual;
    let sufixo =
      filtro === SEM_TURMA_VAL ? '_sem_turma' : filtro ? '_turma_' + filtro.replace(/\s+/g, '_').slice(0, 24) : '_todas';
    if (filtroNomeBuscaDesempenho) {
      sufixo += '_busca_' + filtroNomeBuscaDesempenho.replace(/\s+/g, '_').slice(0, 20);
    }
    baixarCsv('alfatech_desempenho_alunos' + sufixo + '.csv', linhas);
  }

  function coletarFormularioAta() {
    var dH = document.getElementById('ata-horario');
    var dData = document.getElementById('ata-data');
    var dTipo = document.getElementById('ata-tipo');
    var dTurma = document.getElementById('ata-turma');
    var dPauta = document.getElementById('ata-pauta');
    var dDisc = document.getElementById('ata-discussao');
    var dEnc = document.getElementById('ata-encaminhamentos');
    var dPart = document.getElementById('ata-participantes');
    return {
      data: (dData && dData.value) || '',
      horario: sanitizarTexto(dH && dH.value, 40),
      tipo: (dTipo && dTipo.value) || '',
      turma: sanitizarTurma(dTurma && dTurma.value),
      pauta: sanitizarTexto(dPauta && dPauta.value, 4000),
      discussao: sanitizarTexto(dDisc && dDisc.value, 6000),
      encaminhamentos: sanitizarTexto(dEnc && dEnc.value, 4000),
      participantes: sanitizarTexto(dPart && dPart.value, 2000),
      atualizado: new Date().toISOString(),
    };
  }

  function salvarRascunhoAta() {
    try {
      const o = coletarFormularioAta();
      localStorage.setItem(ATA_RASCUNHO_KEY, JSON.stringify(o));
    } catch (_) {}
  }

  function carregarFormularioAta() {
    const u = getUsuario();
    const resp = document.getElementById('ata-responsavel');
    if (resp && u) resp.value = u.nome || '';
    let o = null;
    try {
      const raw = localStorage.getItem(ATA_RASCUNHO_KEY);
      if (raw) o = JSON.parse(raw);
    } catch (_) {}
    const set = function (id, v) {
      const el = document.getElementById(id);
      if (el && v != null) el.value = v;
    };
    if (o) {
      set('ata-data', o.data || '');
      set('ata-horario', o.horario || '');
      set('ata-tipo', o.tipo || '');
      set('ata-turma', o.turma || '');
      set('ata-pauta', o.pauta || '');
      set('ata-discussao', o.discussao || '');
      set('ata-encaminhamentos', o.encaminhamentos || '');
      set('ata-participantes', o.participantes || '');
    } else {
      const hoje = new Date().toISOString().slice(0, 10);
      set('ata-data', hoje);
      const tr = u && u.turma ? u.turma : '';
      set('ata-turma', tr);
    }
  }

  function textoAtaExport() {
    const u = getUsuario();
    const o = coletarFormularioAta();
    const r = (u && u.nome) || '';
    return (
      'ALFATECH — REGISTRO / ATA (rascunho)\r\n' +
      '=====================================\r\n\r\n' +
      'Data: ' +
      (o.data || '—') +
      '\r\n' +
      'Horário: ' +
      (o.horario || '—') +
      '\r\n' +
      'Tipo: ' +
      (o.tipo || '—') +
      '\r\n' +
      'Turma/grupo: ' +
      (o.turma || '—') +
      '\r\n' +
      'Responsável: ' +
      r +
      '\r\n\r\n' +
      'PAUTA / ORDEM DO DIA\r\n' +
      (o.pauta || '') +
      '\r\n\r\n' +
      'DISCUSSÕES E DELIBERAÇÕES\r\n' +
      (o.discussao || '') +
      '\r\n\r\n' +
      'ENCAMINHAMENTOS\r\n' +
      (o.encaminhamentos || '') +
      '\r\n\r\n' +
      'PARTICIPANTES\r\n' +
      (o.participantes || '') +
      '\r\n'
    );
  }

  function baixarTexto(nome, texto) {
    const blob = new Blob([texto], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = nome;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    URL.revokeObjectURL(a.href);
    a.remove();
  }

  function resetLoginParaEscolha() {
    const esc = document.getElementById('login-fase-escolha');
    const fa = document.getElementById('login-fase-aluno');
    const fp = document.getElementById('login-fase-professor');
    if (esc) esc.hidden = false;
    if (fa) fa.hidden = true;
    if (fp) fp.hidden = true;
    const sel = document.getElementById('aluno-demo-select');
    if (sel) sel.selectedIndex = 0;
  }

  function mostrarPainelAluno() {
    const esc = document.getElementById('login-fase-escolha');
    const fa = document.getElementById('login-fase-aluno');
    const fp = document.getElementById('login-fase-professor');
    if (esc) esc.hidden = true;
    if (fa) fa.hidden = false;
    if (fp) fp.hidden = true;
  }

  function mostrarPainelProfessor() {
    const esc = document.getElementById('login-fase-escolha');
    const fa = document.getElementById('login-fase-aluno');
    const fp = document.getElementById('login-fase-professor');
    if (esc) esc.hidden = true;
    if (fa) fa.hidden = true;
    if (fp) fp.hidden = false;
  }

  function popularSelectAlunosDemo() {
    const sel = document.getElementById('aluno-demo-select');
    if (!sel || !Banco || typeof Banco.listarAlunosDemo !== 'function') return;
    while (sel.options.length > 1) sel.remove(1);
    Banco.listarAlunosDemo().forEach(function (a) {
      const opt = document.createElement('option');
      opt.value = a.nome;
      opt.setAttribute('data-turma', a.turma);
      opt.textContent = a.nome + ' — ' + a.turma + ' · Nível ' + a.nivel;
      sel.appendChild(opt);
    });
    sel.addEventListener('change', function () {
      const nomeEl = document.getElementById('nome-aluno');
      const turmaEl = document.getElementById('turma-aluno');
      if (!sel.value) return;
      const o = sel.options[sel.selectedIndex];
      const tm = o.getAttribute('data-turma') || '';
      if (nomeEl) nomeEl.value = sel.value;
      if (turmaEl) turmaEl.value = tm;
    });
  }

  function hidratarIconesMarcados() {
    const Icones = window.AlfaTechIcones;
    if (Icones && typeof Icones.hidratarMarcados === 'function') {
      Icones.hidratarMarcados();
    }
  }

  function setJogoCarregando(on) {
    const el = document.getElementById('alfatech-loading');
    if (!el) return;
    el.hidden = !on;
    el.setAttribute('aria-busy', on ? 'true' : 'false');
    el.setAttribute('aria-hidden', on ? 'false' : 'true');
  }

  function inicializarPaginaJogo() {
    if (!Jogos || typeof Jogos.iniciar !== 'function') {
      console.error('AlfaTech: módulo de jogos não carregou.');
      irPara(ROTAS.alunoAtiv);
      return;
    }
    const base = window.DADOS_ALFATECH;
    if (!base || !base.formarPalavra || !base.completarSilaba || !base.ordenarFrase) {
      irPara(ROTAS.alunoAtiv);
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const nomeJogo = params.get('jogo');
    const validos = { 'formar-palavra': 1, 'completar-silaba': 1, 'ordenar-palavras': 1 };
    if (!nomeJogo || !validos[nomeJogo]) {
      irPara(ROTAS.alunoAtiv);
      return;
    }
    const trilhaEl = document.getElementById('jogo-trilha');
    if (trilhaEl) {
      const passo = ORDEM_JOGOS.indexOf(nomeJogo) + 1;
      const titulo = TITULO_JOGO_CURTO[nomeJogo] || nomeJogo;
      trilhaEl.hidden = false;
      trilhaEl.textContent =
        'Sequência sugerida: etapa ' + passo + ' de ' + ORDEM_JOGOS.length + ' · ' + titulo;
    }
    const prog = getProgressoUsuario();
    const nivelJogo = (prog && prog.nivel) || 1;
    const rotulos = rotulosTransicaoJogo(nomeJogo);
    setJogoCarregando(true);
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        Jogos.iniciar(
          nomeJogo,
          function (concluido, pontos) {
            salvarProgresso(nomeJogo, pontos, concluido);
            if (!concluido || Jogos.getEstado().vidas <= 0) {
              irPara(ROTAS.alunoAtiv);
            }
          },
          {
            onContinuar: function () {
              const prox = proximoJogoNaSequencia(nomeJogo);
              if (prox) irParaJogoComParam(prox);
              else irPara(ROTAS.alunoAtiv);
            },
            onVoltar: function () {
              irPara(ROTAS.alunoAtiv);
            },
            nivelUsuario: nivelJogo,
            textoBtnProxima: rotulos.textoBtnProxima,
            textoBtnVoltar: rotulos.textoBtnVoltar,
          }
        );
        setJogoCarregando(false);
      });
    });
  }

  function atualizarMenu() {
    const u = getUsuario();
    const nomeEl = document.getElementById('nome-usuario');
    if (nomeEl && u) nomeEl.textContent = (u.nome || 'Aluno').split(' ')[0];
    const p = getProgressoUsuario();
    const nivel = (p && p.nivel) || 1;
    const pontos = (p && p.pontos) || 0;
    const ptsNivel = DADOS.pontosPorNivel || [0, 30, 80, 150, 250, 400];
    const proxMeta = ptsNivel[nivel] || ptsNivel[ptsNivel.length - 1];
    const anterior = ptsNivel[nivel - 1] || 0;
    const progresso = proxMeta > anterior ? (pontos - anterior) / (proxMeta - anterior) : 1;
    const nivelTexto = document.getElementById('nivel-mini-texto');
    const barraFill = document.getElementById('barra-mini-fill');
    if (nivelTexto) nivelTexto.textContent = 'Nível ' + nivel;
    if (barraFill) barraFill.style.width = Math.min(100, Math.max(0, progresso * 100)) + '%';
  }

  function atualizarStatusAtividades() {
    const p = getProgressoUsuario();
    document.querySelectorAll('.atividade-status').forEach(function (el) {
      const jogo = el.getAttribute('data-status');
      const ativ = (p && p.atividades && p.atividades[jogo]) || {};
      const concluicoes = ativ.concluicoes || 0;
      el.classList.toggle('concluido', concluicoes > 0);
      if (concluicoes > 0 && Icones && typeof Icones.svg === 'function') {
        el.innerHTML = Icones.svg('check', 'ico-check-status');
      } else {
        el.textContent = '';
      }
    });
  }

  function atualizarConquistas() {
    const p = getProgressoUsuario();
    const nivelNum = document.getElementById('nivel-numero');
    const pontosTotais = document.getElementById('pontos-totais');
    if (nivelNum) nivelNum.textContent = (p && p.nivel) || 1;
    if (pontosTotais) pontosTotais.textContent = (p && p.pontos) || 0;
    const lista = document.getElementById('lista-medalhas');
    if (!lista) return;
    const medalhas = getMedalhasDesbloqueadas();
    lista.innerHTML = medalhas
      .map(function (m) {
        const ic =
          Icones && m.iconeId && typeof Icones.svg === 'function'
            ? Icones.svg(m.iconeId, 'ico-medalha-svg')
            : '';
        return (
          '<div class="medalha-item ' + (m.desbloqueada ? '' : 'bloqueada') + '">' +
          '<span class="medalha-icone" aria-hidden="true">' +
          ic +
          '</span>' +
          '<span class="medalha-nome">' +
          escapeHtml(m.nome) +
          '</span></div>'
        );
      })
      .join('');
  }

  function formatDiaCurto(iso) {
    if (!iso || iso.length < 10) return iso || '';
    return iso.slice(8, 10) + '/' + iso.slice(5, 7);
  }

  function getSeriePontosAcumulados(p) {
    const hist = (p && p.historico) || [];
    const porDia = {};
    hist.forEach(function (h) {
      if (!h.concluido) return;
      const d = h.data || '';
      if (!d) return;
      porDia[d] = (porDia[d] || 0) + (h.pontos || 0);
    });
    const dias = Object.keys(porDia).sort();
    let acc = 0;
    return dias.map(function (d) {
      acc += porDia[d];
      return { label: formatDiaCurto(d), value: acc };
    });
  }

  function montarDistribuicaoStack(itens) {
    const total = itens.reduce(function (s, i) {
      return s + (i.concluicoes || 0);
    }, 0);
    if (total <= 0) {
      return '<p class="grafico-vazio">Sem conclusões para exibir a distribuição.</p>';
    }
    const cores = ['#152a45', '#2d4a73', '#5478a3'];
    let track =
      '<div class="dist-empilhada-track" role="img" aria-label="Proporção de conclusões por tipo de jogo">';
    itens.forEach(function (i, idx) {
      const c = i.concluicoes || 0;
      if (c <= 0) return;
      const pct = (c / total) * 100;
      track +=
        '<span class="dist-empilhada-seg" style="width:' +
        pct +
        '%;background:' +
        cores[idx % cores.length] +
        '" title="' +
        escapeHtml(i.nome) +
        ': ' +
        c +
        '"></span>';
    });
    track += '</div><ul class="dist-legenda">';
    itens.forEach(function (i, idx) {
      const c = i.concluicoes || 0;
      if (c <= 0) return;
      track +=
        '<li><span class="dist-dot" style="background:' +
        cores[idx % cores.length] +
        '"></span>' +
        escapeHtml(i.nome) +
        ' <strong>' +
        c +
        '</strong> (' +
        Math.round((c / total) * 100) +
        '%)</li>';
    });
    track += '</ul>';
    return track;
  }

  function montarGraficoLinhaPontosAcumulados(p) {
    const serie = getSeriePontosAcumulados(p);
    if (!serie.length) {
      return '<p class="grafico-vazio">Ainda não há dias com atividades concluídas no histórico.</p>';
    }
    const w = 340;
    const h = 200;
    const padL = 44;
    const padB = 34;
    const padT = 18;
    const padR = 14;
    const iw = w - padL - padR;
    const ih = h - padT - padB;
    const maxY = Math.max(1, Math.max.apply(null, serie.map(function (s) { return s.value; })));
    const n = serie.length;
    const stepX = n <= 1 ? 0 : iw / (n - 1);
    const ptStr = [];
    const circles = [];
    serie.forEach(function (s, i) {
      const x = padL + i * stepX;
      const y = padT + ih - (s.value / maxY) * ih;
      ptStr.push(x + ',' + y);
      circles.push(
        '<circle cx="' +
        x +
        '" cy="' +
        y +
        '" r="5" fill="#152a45" stroke="#ffffff" stroke-width="1.5"/>'
      );
    });
    const poly =
      '<polyline fill="none" stroke="#152a45" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="' +
      ptStr.join(' ') +
      '"/>';
    const xLast = padL + (n - 1) * stepX;
    const yBase = padT + ih;
    const gradId = 'grad-evolucao-' + String(Math.random()).slice(2, 10);
    const area =
      '<defs><linearGradient id="' +
      gradId +
      '" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#152a45" stop-opacity="0.14"/><stop offset="100%" stop-color="#152a45" stop-opacity="0"/></linearGradient></defs>' +
      '<polygon fill="url(#' +
      gradId +
      ')" points="' +
      padL +
      ',' +
      yBase +
      ' ' +
      ptStr.join(' ') +
      ' ' +
      xLast +
      ',' +
      yBase +
      '"/>';
    const eixoX =
      '<line x1="' +
      padL +
      '" y1="' +
      yBase +
      '" x2="' +
      (w - padR) +
      '" y2="' +
      yBase +
      '" stroke="#cdd3dc" stroke-width="1.2"/>';
    const eixoY =
      '<line x1="' +
      padL +
      '" y1="' +
      padT +
      '" x2="' +
      padL +
      '" y2="' +
      yBase +
      '" stroke="#cdd3dc" stroke-width="1.2"/>';
    const txtY =
      '<text x="10" y="' +
      (padT + ih / 2 + 4) +
      '" font-size="9" fill="rgba(21,42,69,0.5)" transform="rotate(-90 10 ' +
      (padT + ih / 2) +
      ')">Pontos acum.</text>';
    const lab0 = serie[0].label;
    const lab1 = serie[serie.length - 1].label;
    const labXs =
      '<text x="' +
      padL +
      '" y="' +
      (h - 10) +
      '" font-size="10" fill="rgba(21,42,69,0.65)">' +
      escapeHtml(lab0) +
      '</text><text x="' +
      (w - padR) +
      '" y="' +
      (h - 10) +
      '" font-size="10" fill="rgba(21,42,69,0.65)" text-anchor="end">' +
      escapeHtml(lab1) +
      '</text>';
    return (
      '<div class="chart-svg-wrap chart-evolucao">' +
      '<svg viewBox="0 0 ' +
      w +
      ' ' +
      h +
      '" xmlns="http://www.w3.org/2000/svg">' +
      area +
      eixoY +
      eixoX +
      txtY +
      poly +
      circles.join('') +
      labXs +
      '</svg></div>'
    );
  }

  function atualizarGraficosProfessorVisaoLista(lista) {
    const elTipos = document.getElementById('prof-graf-tipos');
    const elTurmas = document.getElementById('prof-graf-turmas');
    let sf = 0;
    let sc = 0;
    let so = 0;
    const porTurma = {};
    lista.forEach(function (a) {
      sf += a.formar || 0;
      sc += a.completar || 0;
      so += a.ordenar || 0;
      const t = (a.turma || '').trim() || '(sem turma)';
      porTurma[t] = (porTurma[t] || 0) + (a.pontos || 0);
    });
    const itensTipo = [
      { nome: 'Formar palavra', concluicoes: sf },
      { nome: 'Completar sílaba', concluicoes: sc },
      { nome: 'Ordenar frase', concluicoes: so },
    ];
    if (elTipos) {
      const tot = sf + sc + so;
      elTipos.innerHTML =
        tot <= 0
          ? '<p class="grafico-vazio">Nenhuma conclusão registrada neste aparelho.</p>'
          : montarDistribuicaoStack(itensTipo);
    }
    if (elTurmas) {
      const turmas = Object.keys(porTurma).sort(function (a, b) {
        return porTurma[b] - porTurma[a];
      });
      if (!turmas.length) {
        elTurmas.innerHTML = '<p class="grafico-vazio">Sem turmas com dados.</p>';
      } else {
        const maxP = Math.max.apply(
          null,
          turmas.map(function (t) {
            return porTurma[t];
          })
        );
        elTurmas.innerHTML = turmas
          .map(function (t) {
            const v = porTurma[t];
            const pct = maxP ? (v / maxP) * 100 : 0;
            return (
              '<div class="grafico-barra-item">' +
              '<span class="label">' +
              escapeHtml(t) +
              '</span>' +
              '<div class="barra"><span style="width:' +
              pct +
              '%"></span></div>' +
              '<span class="valor">' +
              v +
              ' pts</span></div>'
            );
          })
          .join('');
      }
    }
  }

  function exportarMeuRelatorioCsv() {
    const u = getUsuario();
    const p = getProgressoUsuario();
    const totalAtiv = totalAtividadesConcluidas();
    const pontos = (p && p.pontos) || 0;
    const nivel = (p && p.nivel) || 1;
    const nomes = {
      'formar-palavra': 'Formar a palavra',
      'completar-silaba': 'Completar a sílaba',
      'ordenar-palavras': 'Ordenar a frase',
    };
    const atividades = (p && p.atividades) || {};
    const linhas = [
      ['Aluno', u ? u.nome : '', 'Turma', u ? u.turma || '' : '', 'Nível', nivel, 'Pontos totais', pontos, 'Atividades', totalAtiv],
      [],
      ['Atividade', 'Conclusões', 'Pontos na atividade'],
    ];
    Object.keys(atividades).forEach(function (id) {
      const a = atividades[id];
      linhas.push([nomes[id] || id, a.concluicoes || 0, a.totalPontos || 0]);
    });
    const nomeArq = 'alfatech_meu_desempenho_' + (u ? u.nome.replace(/\s+/g, '_').slice(0, 24) : 'usuario') + '.csv';
    baixarCsv(nomeArq, linhas);
  }

  function atualizarRelatorio() {
    const p = getProgressoUsuario();
    const totalAtiv = totalAtividadesConcluidas();
    const pontos = (p && p.pontos) || 0;
    const relAtiv = document.getElementById('rel-atividades');
    const relPontos = document.getElementById('rel-pontos');
    if (relAtiv) relAtiv.textContent = totalAtiv;
    if (relPontos) relPontos.textContent = pontos;
    const nomes = {
      'formar-palavra': 'Formar a palavra',
      'completar-silaba': 'Completar a sílaba',
      'ordenar-palavras': 'Ordenar a frase',
    };
    const idsFixos = ['formar-palavra', 'completar-silaba', 'ordenar-palavras'];
    const atividades = (p && p.atividades) || {};
    const itens = idsFixos.map(function (id) {
      const a = atividades[id] || {};
      return {
        id: id,
        nome: nomes[id] || id,
        concluicoes: a.concluicoes || 0,
        pontos: a.totalPontos || 0,
      };
    });
    const grafico = document.getElementById('grafico-desempenho');
    if (grafico) {
      const maxConcl = Math.max(1, Math.max.apply(null, itens.map(function (i) { return i.concluicoes; })));
      grafico.innerHTML =
        itens
          .map(function (i) {
            return (
              '<div class="grafico-barra-item">' +
              '<span class="label">' +
              escapeHtml(i.nome) +
              '</span>' +
              '<div class="barra"><span style="width:' +
              (maxConcl ? (i.concluicoes / maxConcl) * 100 : 0) +
              '%"></span></div>' +
              '<span class="valor">' +
              i.concluicoes +
              '</span></div>'
            );
          })
          .join('') ||
        '<p class="grafico-vazio">Nenhuma atividade concluída ainda. Jogue para ver seu desempenho aqui!</p>';
    }
    const elDist = document.getElementById('grafico-distribuicao');
    if (elDist) {
      elDist.innerHTML = montarDistribuicaoStack(itens);
    }
    const elEvo = document.getElementById('grafico-evolucao');
    if (elEvo) {
      elEvo.innerHTML = montarGraficoLinhaPontosAcumulados(p);
    }
  }

  /** Preenche nome/turma/checkbox a partir de "lembrar", sem trocar a fase (escolha permanece visível até o clique no portal). */
  function aplicarLembrarAoFormulario() {
    try {
      const raw = localStorage.getItem(REMEMBER_KEY);
      if (!raw) return;
      const o = JSON.parse(raw);
      const tipo = o.tipo === 'professor' ? 'professor' : 'aluno';
      if (tipo === 'professor') {
        const nome = document.getElementById('nome-professor');
        const turma = document.getElementById('turma-professor');
        const lembrar = document.getElementById('lembrar-professor');
        if (nome && o.nome) nome.value = o.nome;
        if (turma && o.turma != null) turma.value = o.turma;
        if (lembrar) lembrar.checked = true;
      } else {
        const nome = document.getElementById('nome-aluno');
        const turma = document.getElementById('turma-aluno');
        const lembrar = document.getElementById('lembrar-aluno');
        if (nome && o.nome) nome.value = o.nome;
        if (turma && o.turma != null) turma.value = o.turma;
        if (lembrar) lembrar.checked = true;
      }
    } catch (_) {}
  }

  function preencherFormAlunoComSessaoSeVazio() {
    const u = getUsuario();
    if (!u || u.tipo !== 'aluno') return;
    const nome = document.getElementById('nome-aluno');
    const turma = document.getElementById('turma-aluno');
    if (nome && !String(nome.value || '').trim() && u.nome) nome.value = u.nome;
    if (turma && u.turma != null && !String(turma.value || '').trim()) turma.value = u.turma;
  }

  function preencherFormProfessorComSessaoSeVazio() {
    const u = getUsuario();
    if (!u || u.tipo !== 'professor') return;
    const nome = document.getElementById('nome-professor');
    const turma = document.getElementById('turma-professor');
    if (nome && !String(nome.value || '').trim() && u.nome) nome.value = u.nome;
    if (turma && u.turma != null && !String(turma.value || '').trim()) turma.value = u.turma;
  }

  function alunoTemProgressoRegistrado() {
    const p = getProgressoUsuario();
    if (!p) return false;
    if ((p.pontos || 0) > 0) return true;
    const at = p.atividades || {};
    const keys = Object.keys(at);
    for (let i = 0; i < keys.length; i++) {
      const a = at[keys[i]];
      if (a && (a.concluicoes || 0) > 0) return true;
    }
    return false;
  }

  function sairSessao(e) {
    if (e) e.preventDefault();
    const u = getUsuario();
    if (u && u.tipo === 'aluno' && alunoTemProgressoRegistrado()) {
      if (!window.confirm('Seu progresso continua salvo neste aparelho. Deseja sair?')) return;
    } else if (u) {
      if (!window.confirm('Deseja sair?')) return;
    }
    setUsuario(null);
    irPara(ROTAS.login);
  }

  /**
   * Um único núcleo de eventos em #app: navegação, formulários e ações,
   * funciona mesmo com cliques em filhos (ícones SVG, textos).
   */
  function ligarNucleoEventos() {
    const app = document.getElementById('app');
    if (!app) {
      console.error('AlfaTech: #app não encontrado.');
      return;
    }

    app.addEventListener(
      'click',
      function (ev) {
        const alvo = ev.target;
        if (!alvo || typeof alvo.closest !== 'function') return;

        if (alvo.closest('#btn-portal-aluno')) {
          ev.preventDefault();
          mostrarPainelAluno();
          preencherFormAlunoComSessaoSeVazio();
          return;
        }
        if (alvo.closest('#btn-portal-professor')) {
          ev.preventDefault();
          mostrarPainelProfessor();
          preencherFormProfessorComSessaoSeVazio();
          return;
        }
        if (alvo.closest('#btn-voltar-portal-aluno')) {
          ev.preventDefault();
          resetLoginParaEscolha();
          return;
        }
        if (alvo.closest('#btn-voltar-portal-professor')) {
          ev.preventDefault();
          resetLoginParaEscolha();
          return;
        }
        if (alvo.closest('#btn-sair') || alvo.closest('#btn-sair-professor')) {
          sairSessao(ev);
          return;
        }
        if (alvo.closest('#export-relatorio-csv')) {
          ev.preventDefault();
          exportarMeuRelatorioCsv();
          return;
        }
        if (alvo.closest('#export-desempenho-detalhado')) {
          ev.preventDefault();
          exportarDesempenhoCsvDetalhado();
          return;
        }
        if (alvo.closest('#btn-ata-salvar')) {
          ev.preventDefault();
          salvarRascunhoAta();
          return;
        }
        if (alvo.closest('#btn-ata-exportar-txt')) {
          ev.preventDefault();
          const nome =
            'alfatech_ata_' + (new Date().toISOString().slice(0, 10) || 'registro') + '.txt';
          baixarTexto(nome, textoAtaExport());
          return;
        }
        if (alvo.closest('#btn-ata-imprimir')) {
          ev.preventDefault();
          window.print();
          return;
        }
      },
      false
    );

    app.addEventListener('change', function (ev) {
      const t = ev.target;
      if (t && t.id === 'filtro-turma-desempenho') {
        filtroTurmaAtual = t.value;
        atualizarTabelaDesempenho();
      }
    });

    app.addEventListener(
      'input',
      function (ev) {
        const t = ev.target;
        if (!t || t.id !== 'filtro-nome-desempenho') return;
        clearTimeout(debounceNomeDesempenhoTimer);
        debounceNomeDesempenhoTimer = setTimeout(function () {
          filtroNomeBuscaDesempenho = sanitizarTexto(t.value, 80);
          atualizarTabelaDesempenho();
        }, 200);
      },
      false
    );

    app.addEventListener('submit', function (ev) {
      const form = ev.target;
      if (!form || !form.id) return;
      if (form.id === 'form-login-aluno') {
        ev.preventDefault();
        const nome = sanitizarNome(document.getElementById('nome-aluno').value);
        const turma = sanitizarTurma(document.getElementById('turma-aluno').value);
        const lembrar = document.getElementById('lembrar-aluno');
        if (!nome) return;
        try {
          if (lembrar && lembrar.checked) {
            localStorage.setItem(REMEMBER_KEY, JSON.stringify({ tipo: 'aluno', nome: nome, turma: turma }));
          } else {
            localStorage.removeItem(REMEMBER_KEY);
          }
        } catch (_) {}
        setUsuario({ nome: nome, turma: turma, tipo: 'aluno' });
        irPara(ROTAS.alunoMenu);
        return;
      }
      if (form.id === 'form-login-professor') {
        ev.preventDefault();
        const nome = sanitizarNome(document.getElementById('nome-professor').value);
        const turma = sanitizarTurma(document.getElementById('turma-professor').value);
        const lembrar = document.getElementById('lembrar-professor');
        if (!nome) return;
        try {
          if (lembrar && lembrar.checked) {
            localStorage.setItem(
              REMEMBER_KEY,
              JSON.stringify({ tipo: 'professor', nome: nome, turma: turma })
            );
          } else {
            localStorage.removeItem(REMEMBER_KEY);
          }
        } catch (_) {}
        setUsuario({ nome: nome, turma: turma, tipo: 'professor' });
        irPara(ROTAS.profMenu);
        return;
      }
      if (form.id === 'form-ata') {
        ev.preventDefault();
      }
    });
  }

  function iniciarSistema() {
    try {
      if (Banco && typeof Banco.aplicarSeedInicial === 'function') {
        Banco.aplicarSeedInicial();
      }
      registrarServiceWorker();

      const pagina = document.body.getAttribute('data-pagina') || 'login';

      if (pagina === 'login') {
        resetLoginParaEscolha();
        popularSelectAlunosDemo();
        ligarNucleoEventos();
        aplicarLembrarAoFormulario();
        hidratarIconesMarcados();
        return;
      }

      if (
        pagina === 'jogo' ||
        pagina === 'aluno-menu' ||
        pagina === 'aluno-atividades' ||
        pagina === 'aluno-conquistas' ||
        pagina === 'aluno-relatorio'
      ) {
        if (!exigirSessaoAluno()) return;
      } else if (
        pagina === 'professor-menu' ||
        pagina === 'professor-visao' ||
        pagina === 'professor-desempenho' ||
        pagina === 'professor-ata'
      ) {
        if (!exigirSessaoProfessor()) return;
      }

      ligarNucleoEventos();
      hidratarIconesMarcados();

      if (pagina === 'aluno-menu') {
        atualizarMenu();
      } else if (pagina === 'aluno-atividades') {
        atualizarStatusAtividades();
      } else if (pagina === 'aluno-conquistas') {
        atualizarConquistas();
      } else if (pagina === 'aluno-relatorio') {
        atualizarRelatorio();
      } else if (pagina === 'jogo') {
        inicializarPaginaJogo();
      } else if (pagina === 'professor-menu') {
        atualizarMenuProfessorDash();
      } else if (pagina === 'professor-visao') {
        atualizarPainelProfessorKpis();
      } else if (pagina === 'professor-desempenho') {
        popularFiltroTurma('filtro-turma-desempenho');
        atualizarTabelaDesempenho();
      } else if (pagina === 'professor-ata') {
        carregarFormularioAta();
      }
    } catch (err) {
      console.error('AlfaTech: falha ao iniciar.', err);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciarSistema);
  } else {
    iniciarSistema();
  }

  window.AlfaTechSistema = {
    iniciar: iniciarSistema,
    irPara: irPara,
    rotas: ROTAS,
    getUsuario: getUsuario,
    setUsuario: setUsuario,
  };
})();
