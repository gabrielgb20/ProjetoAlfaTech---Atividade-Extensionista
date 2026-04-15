/**
 * AlfaTech - Lógica dos jogos de alfabetização
 */

const JogosAlfaTech = (function () {
  const D = window.DADOS_ALFATECH;
  /** Quantidade de questões por entrada em cada atividade (sessão). */
  const QUESTOES_POR_SESSAO = 10;
  let estadoJogo = {
    pontos: 0,
    vidas: 3,
    rodada: 0,
    dadosAtuais: null,
    filaQuestoes: [],
  };

  function montarFilaQuestoes(lista, n) {
    if (!lista || !lista.length) return [];
    const copia = shuffle(lista.slice());
    const out = [];
    for (let i = 0; i < n; i++) {
      out.push(copia[i % copia.length]);
    }
    return out;
  }

  function htmlProgressoQuestao() {
    const atual = Math.min(estadoJogo.rodada + 1, QUESTOES_POR_SESSAO);
    return (
      '<p class="jogo-progresso" aria-live="polite">Questão <strong>' +
      atual +
      '</strong> de ' +
      QUESTOES_POR_SESSAO +
      '</p>'
    );
  }

  function aposAcertoRodada(area, onFim, pontosRodada, montarProxima) {
    estadoJogo.pontos += pontosRodada;
    atualizarUIJogo(estadoJogo.pontos, estadoJogo.vidas);
    estadoJogo.rodada++;
    if (estadoJogo.rodada < QUESTOES_POR_SESSAO) {
      setTimeout(function () {
        montarProxima(area, onFim);
      }, 480);
      return;
    }
    if (estadoJogo.opcoes && estadoJogo.opcoes.onContinuar && estadoJogo.opcoes.onVoltar) {
      const op = Object.assign({}, estadoJogo.opcoes, {
        tituloTransicao: 'Atividade concluída!',
        subtituloTransicao: QUESTOES_POR_SESSAO + ' questões · pontos totais nesta atividade',
      });
      mostrarTransicao(area, estadoJogo.pontos, onFim, op);
    } else {
      setTimeout(function () {
        onFim(true, estadoJogo.pontos);
      }, 600);
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function maxDificuldadePermitida(nivelUsuario) {
    const n = Math.max(1, parseInt(String(nivelUsuario), 10) || 1);
    if (n <= 1) return 1;
    if (n === 2) return 2;
    return 3;
  }

  function filtrarPorDificuldade(lista, nivelUsuario) {
    const maxD = maxDificuldadePermitida(nivelUsuario);
    const f = lista.filter(function (item) {
      return (item.dificuldade || 1) <= maxD;
    });
    return f.length ? f : lista;
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }

  function mostrarToast(mensagem, tipo) {
    const el = document.getElementById('feedback-toast');
    if (!el) return;
    el.textContent = mensagem;
    el.className = 'toast mostrar ' + (tipo === 'certo' ? 'certo' : tipo === 'aviso' ? 'aviso' : 'errado');
    clearTimeout(el._toastTimer);
    el._toastTimer = setTimeout(function () {
      el.classList.remove('mostrar');
    }, tipo === 'aviso' ? 2200 : 1700);
  }

  function atualizarUIJogo(pontos, vidas) {
    const pts = document.getElementById('jogo-pontos');
    const v = document.getElementById('jogo-vidas');
    if (pts) pts.textContent = (pontos || 0) + ' pts';
    if (v) {
      const Ico = window.AlfaTechIcones;
      if (Ico && typeof Ico.htmlVidas === 'function') v.innerHTML = Ico.htmlVidas(vidas);
      else v.textContent = '';
    }
  }

  function limparSelecaoJogo(root, classe) {
    if (!root) return;
    root.querySelectorAll('.' + classe).forEach(function (n) {
      n.classList.remove('selecionado-toque');
    });
  }

  // ---- Jogo 1: Formar a palavra ----
  function montarFormarPalavra(area, onFim) {
    if (!D || !D.formarPalavra || !D.formarPalavra.length) {
      area.innerHTML = '<p class="turma-info">Erro ao carregar palavras. Verifique se dados.js está incluído antes de jogos.js.</p>';
      return;
    }
    const item = estadoJogo.filaQuestoes[estadoJogo.rodada];
    if (!item) {
      area.innerHTML = '<p class="turma-info">Não há itens para este nível. Tente outro jogo.</p>';
      return;
    }
    const silabas = item.silabas;
    const chips = silabas.map(function (s, idx) {
      return { silaba: s, id: 's' + idx + '-' + Math.random().toString(36).slice(2, 7) };
    });
    const chipsEmbaralhados = shuffle(chips);
    estadoJogo.dadosAtuais = { palavra: item.palavra, silabas: item.silabas };
    estadoJogo.errouVerificacaoNestaRodada = false;

    const htmlSlots = silabas
      .map(function (_, i) {
        return '<span class="silaba-slot" tabindex="0" role="button" aria-label="Espaço ' + (i + 1) + '" data-slot="' + i + '"></span>';
      })
      .join('');

    area.innerHTML =
      htmlProgressoQuestao() +
      '<p class="palavra-alvo">Monte a palavra <span class="dica-arraste">(arraste ou toque nas sílabas)</span></p>' +
      '<div class="silabas-container" id="container-silabas">' +
      chipsEmbaralhados
        .map(function (c) {
          return (
            '<span class="silaba-draggable" draggable="true" data-silaba="' +
            escapeHtml(c.silaba) +
            '" data-chip-id="' +
            escapeHtml(c.id) +
            '">' +
            escapeHtml(c.silaba) +
            '</span>'
          );
        })
        .join('') +
      '</div>' +
      '<div class="palavra-alvo silabas-linha" id="area-slots">' +
      htmlSlots +
      '</div>' +
      '<button type="button" class="btn-verificar" id="btn-verificar-formar">Verificar</button>';

    const containerSilabas = document.getElementById('container-silabas');
    const areaSlots = document.getElementById('area-slots');
    const slots = areaSlots.querySelectorAll('.silaba-slot');
    const slotsPreenchidos = silabas.map(function () {
      return null;
    });

    function chipNoSlot(chipId) {
      for (let i = 0; i < slotsPreenchidos.length; i++) {
        if (slotsPreenchidos[i] && slotsPreenchidos[i].id === chipId) return i;
      }
      return -1;
    }

    function obterChipEl(chipId) {
      return containerSilabas.querySelector('.silaba-draggable[data-chip-id="' + String(chipId).replace(/"/g, '') + '"]');
    }

    function liberarSlot(i) {
      const o = slotsPreenchidos[i];
      if (!o) return;
      slotsPreenchidos[i] = null;
      slots[i].textContent = '';
      slots[i].classList.remove('preenchido');
      const el = obterChipEl(o.id);
      if (el) {
        el.style.display = '';
        el.classList.remove('em-uso');
      }
    }

    function colocarNoSlot(i, silaba, chipId) {
      const idxAnt = chipNoSlot(chipId);
      if (idxAnt >= 0) liberarSlot(idxAnt);
      if (slotsPreenchidos[i]) liberarSlot(i);
      slotsPreenchidos[i] = { silaba: silaba, id: chipId };
      slots[i].textContent = silaba;
      slots[i].classList.add('preenchido');
      const el = obterChipEl(chipId);
      if (el) {
        el.style.display = 'none';
        el.classList.add('em-uso');
      }
    }

    slots.forEach(function (slot, i) {
      slot.addEventListener('dragover', function (e) {
        e.preventDefault();
        slot.classList.add('preenchido');
      });
      slot.addEventListener('dragleave', function () {
        if (!slotsPreenchidos[i]) slot.classList.remove('preenchido');
      });
      slot.addEventListener('drop', function (e) {
        e.preventDefault();
        slot.classList.remove('preenchido');
        const silaba = e.dataTransfer.getData('text/silaba') || e.dataTransfer.getData('text/plain');
        const chipId = e.dataTransfer.getData('text/chipid');
        if (!silaba || !chipId) return;
        colocarNoSlot(i, silaba, chipId);
      });
      slot.addEventListener('click', function () {
        if (slotsPreenchidos[i]) {
          liberarSlot(i);
          limparSelecaoJogo(area, 'silaba-draggable');
          estadoJogo.chipSelecionado = null;
          return;
        }
        const sel = estadoJogo.chipSelecionado;
        if (sel && sel.silaba && sel.id) {
          colocarNoSlot(i, sel.silaba, sel.id);
          limparSelecaoJogo(area, 'silaba-draggable');
          estadoJogo.chipSelecionado = null;
        }
      });
    });

    estadoJogo.chipSelecionado = null;
    containerSilabas.querySelectorAll('.silaba-draggable').forEach(function (el) {
      el.addEventListener('dragstart', function (e) {
        const sid = el.getAttribute('data-chip-id');
        const s = el.getAttribute('data-silaba');
        e.dataTransfer.setData('text/silaba', s);
        e.dataTransfer.setData('text/chipid', sid);
        e.dataTransfer.setData('text/plain', s);
        el.classList.add('arrastando');
      });
      el.addEventListener('dragend', function () {
        el.classList.remove('arrastando');
      });
      el.addEventListener('click', function () {
        if (el.style.display === 'none') return;
        limparSelecaoJogo(area, 'silaba-draggable');
        el.classList.add('selecionado-toque');
        estadoJogo.chipSelecionado = { silaba: el.getAttribute('data-silaba'), id: el.getAttribute('data-chip-id') };
      });
    });

    document.getElementById('btn-verificar-formar').addEventListener('click', function () {
      if (slotsPreenchidos.some(function (x) { return !x; })) {
        mostrarToast('Coloque todas as sílabas nos espaços!', 'errado');
        return;
      }
      const sequencia = slotsPreenchidos.map(function (x) { return x.silaba; }).join('');
      const palavraCorreta = item.palavra.normalize('NFD').replace(/\p{Diacritic}/gu, '');
      const sequenciaNorm = sequencia.normalize('NFD').replace(/\p{Diacritic}/gu, '');
      const certo = sequenciaNorm === palavraCorreta;
      if (certo) {
        mostrarToast('Muito bem! Palavra correta!', 'certo');
        aposAcertoRodada(area, onFim, 15, montarFormarPalavra);
      } else {
        if (!estadoJogo.errouVerificacaoNestaRodada) {
          estadoJogo.errouVerificacaoNestaRodada = true;
          const dica =
            sequenciaNorm.length < palavraCorreta.length
              ? 'Faltam sílabas na ordem certa. Tente de novo!'
              : 'Quase! Confira a ordem das sílabas.';
          mostrarToast(dica, 'aviso');
          return;
        }
        estadoJogo.vidas--;
        const dicaSilaba = item.silabas && item.silabas[0] ? item.silabas[0] : '';
        mostrarToast(
          dicaSilaba
            ? 'Quase! Dica: a palavra começa com «' + dicaSilaba + '». Você consegue na próxima!'
            : 'Tente montar de novo. Você consegue!',
          'aviso'
        );
        atualizarUIJogo(estadoJogo.pontos, estadoJogo.vidas);
        if (estadoJogo.vidas <= 0) onFim(false, 0);
        else setTimeout(function () { montarFormarPalavra(area, onFim); }, 1600);
      }
    });
  }

  function mostrarTransicao(area, pontosRodada, onFim, opcoes) {
    const pts = typeof pontosRodada === 'number' ? pontosRodada : 0;
    const Ico = window.AlfaTechIcones;
    const icoCelebr =
      Ico && typeof Ico.htmlCelebracao === 'function'
        ? '<span class="transicao-icone" aria-hidden="true">' + Ico.htmlCelebracao('ico-transicao') + '</span>'
        : '';
    const titulo = (opcoes && opcoes.tituloTransicao) || 'Parabéns!';
    const subLinha =
      opcoes && opcoes.subtituloTransicao
        ? '<p class="transicao-sub">' + escapeHtml(opcoes.subtituloTransicao) + '</p>'
        : '';
    const txtProx = (opcoes && opcoes.textoBtnProxima) || 'Próxima etapa';
    const txtVolta = (opcoes && opcoes.textoBtnVoltar) || 'Voltar à lista de atividades';
    area.innerHTML =
      '<div class="tela-transicao">' +
      icoCelebr +
      '<h3 class="transicao-titulo">' +
      escapeHtml(titulo) +
      '</h3>' +
      subLinha +
      '<p class="transicao-pontos">' +
      pts +
      ' pontos</p>' +
      '<div class="botoes-transicao">' +
      '<button type="button" class="btn btn-primario" id="btn-proxima-transicao">' +
      escapeHtml(txtProx) +
      '</button>' +
      '<button type="button" class="btn btn-secundario" id="btn-voltar-transicao">' +
      escapeHtml(txtVolta) +
      '</button>' +
      '</div></div>';
    document.getElementById('btn-proxima-transicao').addEventListener('click', function () {
      onFim(true, pts);
      opcoes.onContinuar();
    });
    document.getElementById('btn-voltar-transicao').addEventListener('click', function () {
      onFim(true, pts);
      opcoes.onVoltar();
    });
  }

  /** Sílabas da palavra (mesma divisão de «formar palavra»); fallback só para 2 sílabas. */
  function obterSilabasParaCompletar(item) {
    const palavra = item.palavra;
    const fp = D.formarPalavra;
    for (let i = 0; i < fp.length; i++) {
      if (fp[i].palavra === palavra) {
        return fp[i].silabas.slice();
      }
    }
    const s = item.silabaFalta;
    const resto = item.palavra.replace(s, '').trim();
    if (item.posicao === 0) return [s, resto];
    if (item.posicao === 1) return [resto, s];
    return null;
  }

  // ---- Jogo 2: Completar a sílaba ----
  function montarCompletarSilaba(area, onFim) {
    if (!D || !D.completarSilaba || !D.completarSilaba.length) {
      area.innerHTML = '<p class="turma-info">Erro ao carregar atividades de sílaba.</p>';
      return;
    }
    const item = estadoJogo.filaQuestoes[estadoJogo.rodada];
    if (!item) {
      area.innerHTML = '<p class="turma-info">Não há itens para este nível.</p>';
      return;
    }
    const silabasArr = obterSilabasParaCompletar(item);
    if (!silabasArr || item.posicao < 0 || item.posicao >= silabasArr.length) {
      area.innerHTML = '<p class="turma-info">Erro: dados da palavra incompletos.</p>';
      return;
    }
    const silabaCerta = item.silabaFalta;
    const todasSilabas = D.formarPalavra.flatMap(function (x) { return x.silabas; });
    const outras = todasSilabas.filter(function (s) { return s !== silabaCerta; });
    const opcoesSil = shuffle([silabaCerta, outras[0] || 'CA', outras[1] || 'SA', outras[2] || 'BO']).slice(0, 4);
    estadoJogo.dadosAtuais = { palavra: item.palavra, silabaCerta: silabaCerta };
    estadoJogo.errouCompletarNestaRodada = false;

    const lacuna = '<span class="lacuna" id="lacuna-silaba">___</span>';
    const palavraVisual = silabasArr
      .map(function (syl, idx) {
        return idx === item.posicao ? lacuna : escapeHtml(syl);
      })
      .join(' ');

    area.innerHTML =
      htmlProgressoQuestao() +
      '<p class="palavra-alvo">Qual sílaba completa a palavra?</p>' +
      '<p class="palavra-completar">' +
      palavraVisual +
      '</p>' +
      '<div class="opcoes-silaba" id="opcoes-silaba">' +
      opcoesSil
        .map(function (s) {
          return (
            '<button type="button" class="opcao-silaba" data-silaba="' + escapeHtml(s) + '">' + escapeHtml(s) + '</button>'
          );
        })
        .join('') +
      '</div>';

    const opcoesEl = document.getElementById('opcoes-silaba');
    opcoesEl.querySelectorAll('.opcao-silaba').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (btn.disabled) return;
        const escolhida = btn.getAttribute('data-silaba');
        const certo = escolhida === silabaCerta;
        if (certo) {
          btn.classList.add('certo');
          opcoesEl.querySelectorAll('.opcao-silaba').forEach(function (b) { b.disabled = true; });
          mostrarToast('Parabéns! Correto!', 'certo');
          aposAcertoRodada(area, onFim, 12, montarCompletarSilaba);
        } else {
          btn.classList.add('errado');
          if (!estadoJogo.errouCompletarNestaRodada) {
            estadoJogo.errouCompletarNestaRodada = true;
            const ult = silabasArr.length - 1;
            let dica = 'Dica: pense na sílaba que falta.';
            if (item.posicao === 0) dica = 'Dica: a palavra começa com a sílaba que falta.';
            else if (item.posicao === ult) dica = 'Dica: pense em como a palavra termina.';
            else dica = 'Dica: pense na sílaba do meio.';
            mostrarToast('Não foi dessa vez. ' + dica, 'aviso');
            setTimeout(function () { btn.classList.remove('errado'); }, 600);
            return;
          }
          opcoesEl.querySelectorAll('.opcao-silaba').forEach(function (b) { b.disabled = true; });
          estadoJogo.vidas--;
          mostrarToast('A sílaba certa era: ' + silabaCerta, 'errado');
          atualizarUIJogo(estadoJogo.pontos, estadoJogo.vidas);
          if (estadoJogo.vidas <= 0) onFim(false, 0);
          else setTimeout(function () { montarCompletarSilaba(area, onFim); }, 2000);
        }
      });
    });
  }

  // ---- Jogo 3: Ordenar a frase ----
  function montarOrdenarFrase(area, onFim) {
    if (!D || !D.ordenarFrase || !D.ordenarFrase.length) {
      area.innerHTML = '<p class="turma-info">Erro ao carregar frases.</p>';
      return;
    }
    const alvo = estadoJogo.filaQuestoes[estadoJogo.rodada];
    if (!alvo) {
      area.innerHTML = '<p class="turma-info">Não há frases para este nível.</p>';
      return;
    }
    const frase = alvo.palavras;
    const chips = frase.map(function (p, idx) {
      return { palavra: p, id: 'w' + idx + '-' + Math.random().toString(36).slice(2, 7) };
    });
    const palavrasEmbaralhadas = shuffle(chips);
    estadoJogo.dadosAtuais = { frase: frase };
    estadoJogo.errouFraseNestaRodada = false;

    const htmlSlots = frase
      .map(function (_, i) {
        return '<span class="frase-slot" tabindex="0" role="button" data-slot="' + i + '"></span>';
      })
      .join('');

    area.innerHTML =
      htmlProgressoQuestao() +
      '<p class="palavra-alvo">Ordene a frase <span class="dica-arraste">(arraste ou toque nas palavras)</span></p>' +
      '<div class="frase-slots" id="frase-slots">' +
      htmlSlots +
      '</div>' +
      '<div class="palavras-disponiveis" id="palavras-disponiveis">' +
      palavrasEmbaralhadas
        .map(function (c) {
          return (
            '<span class="palavra-chip" draggable="true" data-palavra="' +
            escapeHtml(c.palavra) +
            '" data-chip-id="' +
            escapeHtml(c.id) +
            '">' +
            escapeHtml(c.palavra) +
            '</span>'
          );
        })
        .join('') +
      '</div>' +
      '<button type="button" class="btn-verificar" id="btn-verificar-frase">Verificar</button>';

    const areaSlots = document.getElementById('frase-slots');
    const pool = document.getElementById('palavras-disponiveis');
    const slots = areaSlots.querySelectorAll('.frase-slot');
    const numSlots = frase.length;
    const slotsPreenchidos = Array(numSlots)
      .fill(0)
      .map(function () { return null; });

    function chipNoSlotPalavra(chipId) {
      for (let i = 0; i < numSlots; i++) {
        if (slotsPreenchidos[i] && slotsPreenchidos[i].id === chipId) return i;
      }
      return -1;
    }

    function obterChipPalavraEl(chipId) {
      return pool.querySelector('.palavra-chip[data-chip-id="' + String(chipId).replace(/"/g, '') + '"]');
    }

    function liberarSlotFrase(i) {
      const o = slotsPreenchidos[i];
      if (!o) return;
      slotsPreenchidos[i] = null;
      slots[i].textContent = '';
      slots[i].classList.remove('preenchido');
      const el = obterChipPalavraEl(o.id);
      if (el) {
        el.style.display = '';
        el.classList.remove('em-uso');
      }
    }

    function colocarNaFraseSlot(i, palavra, chipId) {
      const idxAnt = chipNoSlotPalavra(chipId);
      if (idxAnt >= 0) liberarSlotFrase(idxAnt);
      if (slotsPreenchidos[i]) liberarSlotFrase(i);
      slotsPreenchidos[i] = { palavra: palavra, id: chipId };
      slots[i].textContent = palavra;
      slots[i].classList.add('preenchido');
      const el = obterChipPalavraEl(chipId);
      if (el) {
        el.style.display = 'none';
        el.classList.add('em-uso');
      }
    }

    slots.forEach(function (slot, i) {
      slot.addEventListener('dragover', function (e) { e.preventDefault(); });
      slot.addEventListener('drop', function (e) {
        e.preventDefault();
        const palavra = e.dataTransfer.getData('text/palavra') || e.dataTransfer.getData('text/plain');
        const chipId = e.dataTransfer.getData('text/chipid');
        if (!palavra || !chipId) return;
        colocarNaFraseSlot(i, palavra, chipId);
      });
      slot.addEventListener('click', function () {
        if (slotsPreenchidos[i]) {
          liberarSlotFrase(i);
          limparSelecaoJogo(area, 'palavra-chip');
          estadoJogo.chipFraseSelecionado = null;
          return;
        }
        const sel = estadoJogo.chipFraseSelecionado;
        if (sel && sel.palavra && sel.id) {
          colocarNaFraseSlot(i, sel.palavra, sel.id);
          limparSelecaoJogo(area, 'palavra-chip');
          estadoJogo.chipFraseSelecionado = null;
        }
      });
    });

    estadoJogo.chipFraseSelecionado = null;
    pool.querySelectorAll('.palavra-chip').forEach(function (el) {
      el.addEventListener('dragstart', function (e) {
        const pid = el.getAttribute('data-chip-id');
        const palavra = el.getAttribute('data-palavra');
        e.dataTransfer.setData('text/palavra', palavra);
        e.dataTransfer.setData('text/chipid', pid);
        e.dataTransfer.setData('text/plain', palavra);
        el.classList.add('arrastando');
      });
      el.addEventListener('dragend', function () { el.classList.remove('arrastando'); });
      el.addEventListener('click', function () {
        if (el.style.display === 'none') return;
        limparSelecaoJogo(area, 'palavra-chip');
        el.classList.add('selecionado-toque');
        estadoJogo.chipFraseSelecionado = { palavra: el.getAttribute('data-palavra'), id: el.getAttribute('data-chip-id') };
      });
    });

    document.getElementById('btn-verificar-frase').addEventListener('click', function () {
      if (slotsPreenchidos.some(function (p) { return !p; })) {
        mostrarToast('Coloque todas as palavras na ordem!', 'errado');
        return;
      }
      const ordem = slotsPreenchidos.map(function (x) { return x.palavra; });
      const certo = ordem.every(function (p, idx) { return p === frase[idx]; });
      if (certo) {
        mostrarToast('Frase correta! Muito bem!', 'certo');
        aposAcertoRodada(area, onFim, 18, montarOrdenarFrase);
      } else {
        if (!estadoJogo.errouFraseNestaRodada) {
          estadoJogo.errouFraseNestaRodada = true;
          mostrarToast('Quase! Leia em voz alta e ajuste a ordem.', 'aviso');
          return;
        }
        estadoJogo.vidas--;
        const p0 = frase && frase[0] ? frase[0] : '';
        mostrarToast(
          p0
            ? 'Dica: a frase começa com «' + p0 + '». Revise a ordem e tente de novo!'
            : 'Revise a ordem e tente de novo.',
          'aviso'
        );
        atualizarUIJogo(estadoJogo.pontos, estadoJogo.vidas);
        if (estadoJogo.vidas <= 0) onFim(false, 0);
        else setTimeout(function () { montarOrdenarFrase(area, onFim); }, 1600);
      }
    });
  }

  function iniciarJogo(nomeJogo, onFim, opcoes) {
    const nivelU = opcoes && opcoes.nivelUsuario != null ? opcoes.nivelUsuario : 1;
    let fila = [];
    if (nomeJogo === 'formar-palavra' && D && D.formarPalavra) {
      fila = montarFilaQuestoes(filtrarPorDificuldade(D.formarPalavra, nivelU), QUESTOES_POR_SESSAO);
    } else if (nomeJogo === 'completar-silaba' && D && D.completarSilaba) {
      fila = montarFilaQuestoes(filtrarPorDificuldade(D.completarSilaba, nivelU), QUESTOES_POR_SESSAO);
    } else if (nomeJogo === 'ordenar-palavras' && D && D.ordenarFrase) {
      fila = montarFilaQuestoes(filtrarPorDificuldade(D.ordenarFrase, nivelU), QUESTOES_POR_SESSAO);
    }
    estadoJogo = {
      pontos: 0,
      vidas: 3,
      rodada: 0,
      dadosAtuais: null,
      opcoes: opcoes || null,
      nivelUsuario: nivelU,
      filaQuestoes: fila,
    };
    const area = document.getElementById('area-jogo');
    if (!area) return;
    atualizarUIJogo(0, 3);

    if (nomeJogo === 'formar-palavra') montarFormarPalavra(area, onFim);
    else if (nomeJogo === 'completar-silaba') montarCompletarSilaba(area, onFim);
    else if (nomeJogo === 'ordenar-palavras') montarOrdenarFrase(area, onFim);
  }

  return {
    iniciar: iniciarJogo,
    getEstado: function () { return Object.assign({}, estadoJogo); },
  };
})();

if (typeof window !== 'undefined') {
  window.JogosAlfaTech = JogosAlfaTech;
}
