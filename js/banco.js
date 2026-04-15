/**
 * AlfaTech — Banco de dados local (demonstração)
 * Registra alunos iniciais no localStorage, sem sobrescrever dados já existentes.
 */
(function () {
  var STORAGE_KEY = 'alfatech_dados';
  /** v2: 10 alunos por turma; mudança de chave refaz o merge para quem tinha só v1. */
  var FLAG_SEED = 'alfatech_banco_alunos_v2';

  function normalizarId(nome) {
    return String(nome || '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '_');
  }

  function montarHistorico(seedIdx, f, c, o) {
    var h = [];
    var dia = 6 + (seedIdx % 10);
    function adicionar(jogo, pts) {
      if (dia > 28) dia = 28;
      h.push({
        data: '2026-03-' + (dia < 10 ? '0' + dia : String(dia)),
        jogo: jogo,
        pontos: pts,
        concluido: true,
      });
      dia += 2 + (seedIdx % 3);
    }
    if (f) adicionar('formar-palavra', 15);
    if (c) adicionar('completar-silaba', 12);
    if (o) adicionar('ordenar-palavras', 18);
    return h;
  }

  function nivelParaPontos(pontos) {
    var lim = [0, 30, 80, 150, 250, 400];
    var n = 1;
    for (var i = lim.length - 1; i >= 0; i--) {
      if (pontos >= lim[i]) {
        n = i + 1;
        break;
      }
    }
    return Math.min(6, n);
  }

  function montarRegistroDemo(nome, turma, nivelBase, indiceNaTurma, historicoIdx) {
    var i = indiceNaTurma;
    var fc = 1 + Math.floor(i / 4);
    var cc = Math.max(0, Math.floor(i / 3) - (i % 4 === 0 ? 1 : 0));
    var oc = Math.max(0, Math.floor((i + 1) / 5));
    fc = Math.min(5, fc);
    cc = Math.min(5, cc);
    oc = Math.min(4, oc);
    var tpF = fc * 15;
    var tpC = cc * 12;
    var tpO = oc * 18;
    var pontos = tpF + tpC + tpO + (i % 3) * 2;
    var nivel = nivelParaPontos(pontos);
    if (nivel < nivelBase) nivel = nivelBase;
    return {
      nome: nome,
      turma: turma,
      pontos: pontos,
      nivel: nivel,
      atividades: {
        'formar-palavra': { concluicoes: fc, totalPontos: tpF },
        'completar-silaba': { concluicoes: cc, totalPontos: tpC },
        'ordenar-palavras': { concluicoes: oc, totalPontos: tpO },
      },
      historico: montarHistorico(historicoIdx, fc > 0, cc > 0, oc > 0),
    };
  }

  /**
   * 10 alunos por turma (dados fictícios para demonstração do painel do professor).
   */
  var TURMAS_E_NOMES = [
    {
      turma: '2º ano A',
      nivelBase: 1,
      nomes: [
        'Ana Clara',
        'Beatriz Oliveira',
        'Caio Ferreira',
        'Daniela Rocha',
        'Eduardo Alves',
        'Fernanda Costa',
        'Gabriel Matheus Rodrigues Vieira',
        'Helena Dias',
        'Igor Nunes',
        'Julia Martins',
      ],
    },
    {
      turma: '3º ano B',
      nivelBase: 2,
      nomes: [
        'Bruno Santos',
        'Camila Souza',
        'Diego Pereira',
        'Emanuela Cardoso',
        'Felipe Moura',
        'Giovana Ribeiro',
        'Henrique Teixeira',
        'Isabela Freitas',
        'João Victor Lopes',
        'Karina Mendes',
      ],
    },
    {
      turma: '4º ano C',
      nivelBase: 3,
      nomes: [
        'Carolina Lima',
        'Lucas Barros',
        'Mariana Azevedo',
        'Nicolas Campos',
        'Olivia Duarte',
        'Pedro Henrique Gomes',
        'Rafael Pinto',
        'Sabrina Monteiro',
        'Thiago Vasconcelos',
        'Vanessa Correa',
      ],
    },
  ];

  var SEED_ALUNOS = [];
  TURMAS_E_NOMES.forEach(function (bloco, tIdx) {
    bloco.nomes.forEach(function (nome, idx) {
      var globalIdx = tIdx * 10 + idx;
      SEED_ALUNOS.push(montarRegistroDemo(nome, bloco.turma, bloco.nivelBase, idx, globalIdx));
    });
  });

  function montarRegistro(seed) {
    return {
      nomeExibicao: seed.nome,
      turma: seed.turma,
      pontos: seed.pontos,
      nivel: seed.nivel,
      atividades: JSON.parse(JSON.stringify(seed.atividades || {})),
      historico: (seed.historico || []).slice(),
    };
  }

  function aplicarSeedInicial() {
    try {
      if (localStorage.getItem(FLAG_SEED) === '1') return;
      var raw = localStorage.getItem(STORAGE_KEY);
      var dados = raw ? JSON.parse(raw) : {};
      if (typeof dados !== 'object' || dados === null) dados = {};

      SEED_ALUNOS.forEach(function (seed) {
        var id = normalizarId(seed.nome);
        if (!id || dados[id]) return;
        dados[id] = montarRegistro(seed);
      });

      localStorage.setItem(STORAGE_KEY, JSON.stringify(dados));
      localStorage.setItem(FLAG_SEED, '1');
    } catch (_) {}
  }

  function listarAlunosDemo() {
    return SEED_ALUNOS.map(function (s) {
      return { nome: s.nome, turma: s.turma, nivel: s.nivel, pontos: s.pontos };
    }).sort(function (a, b) {
      var t = a.turma.localeCompare(b.turma, 'pt-BR');
      if (t !== 0) return t;
      return a.nome.localeCompare(b.nome, 'pt-BR');
    });
  }

  window.AlfaTechBanco = {
    aplicarSeedInicial: aplicarSeedInicial,
    listarAlunosDemo: listarAlunosDemo,
    normalizarIdUsuario: normalizarId,
  };
})();
