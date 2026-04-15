# AlfaTech – Tecnologia na Alfabetização

Web-App gamificado para reforço da alfabetização (Ensino Fundamental I), desenvolvido no âmbito das Atividades Extensionistas – UNINTER.

## Autoria

- **Desenvolvedor:** Gabriel Matheus Rodrigues Vieira  
- **RU:** 4379832  
- **Curso:** CST em Gestão da Tecnologia da Informação (UNINTER)  
- **Disciplina / entrega:** Atividade Extensionista II: Tecnologia Aplicada a Inclusão Digital - Projeto  
- **Orientador(a):** *(preencher)*  
- **Semestre / ano:** *(preencher)*  

## O que o sistema entrega (objetivos mensuráveis)

- Três tipos de atividade interativa (formar palavra, completar sílaba, ordenar frase).
- Pontuação, níveis, medalhas e relatórios para aluno e professor.
- Dados persistidos **apenas no navegador** (`localStorage`), com painel do professor e exportação CSV.
- PWA com service worker (uso offline após o primeiro carregamento).

## Melhorias aplicadas (manutenção, UX e acessibilidade)

- **Rodapé do desenvolvedor** centralizado em `js/desenvolvedor.js` (um único lugar para nome e instituição).
- **Professor — Desempenho**: busca por nome do aluno (combinada ao filtro de turma) e sufixo no arquivo CSV quando houver busca.
- **Saída**: confirmação ao sair (mensagem específica para aluno com progresso salvo).
- **Jogo**: indicador de carregamento ao abrir a atividade; pontos com `aria-live`; dicas extras ao perder vida em “formar palavra” e “ordenar frase”.
- **Nomes**: normalização de espaços ao salvar login.
- **Acessibilidade**: foco visível (`:focus-visible`) em controles principais; área de toque mínima nos cards de menu/atividades.
- **Cache PWA**: versão do cache incrementada em `sw.js` ao incluir `desenvolvedor.js` (evita JS antigo preso offline).
- **Documentação**: diagrama de fluxo em `docs/fluxo-alfatech.md`.

## Privacidade e dados

Não há backend neste projeto: nomes, turmas e pontos ficam **somente no aparelho** (armazenamento local do navegador). Limpar os dados do site ou usar outro navegador apaga ou isola essas informações.

## Checklist rápido de testes (antes de entregar)

1. Login aluno → menu → atividades → cada jogo → voltar.  
2. Login professor → desempenho → filtrar por turma e por nome → exportar CSV.  
3. PWA: primeiro acesso online; depois ativar modo avião e abrir de novo (telas em cache).  
4. Sair (aluno com pontos) e confirmar diálogo.  

Para a entrega acadêmica, você pode anexar **capturas de tela** do login, de uma atividade e do painel do professor.

## Novidades (progressão do projeto)

- **PWA (uso offline)**: o app pode ser instalado no celular/tablet e funciona sem internet após o primeiro acesso (service worker + `manifest.json`).
- **Painel do professor**: ao entrar como "Sou professor(a)", o menu exibe **Relatório da turma**, com lista de alunos que já usaram o AlfaTech naquele navegador (pontos, nível e atividades concluídas).
- **Tela de transição**: após acertar uma atividade, o aluno vê "Parabéns! +X pontos" e pode escolher **Próxima atividade** ou **Voltar às atividades**.
- **Mais conteúdo**: novas palavras (janela, melancia, pipoca, caderno, etc.) e frases para os jogos.

## Como executar

1. Abra a pasta do projeto no computador.
2. Dê um duplo clique em **`index.html`** para abrir no navegador.

Ou, se preferir usar um servidor local (recomendado para evitar restrições de arquivo local):

- Com **Node.js**: instale o pacote `npx serve` e execute na pasta do projeto:
  ```bash
  npx serve -l 3000
  ```
  Depois acesse: http://localhost:3000

- Com **Python 3**:
  ```bash
  python -m http.server 8000
  ```
  Acesse: http://localhost:8000

## Funcionalidades

- **Login**: nome do aluno ou professor e turma (opcional).
- **Atividades**:
  - **Formar a palavra**: arrastar sílabas para montar a palavra.
  - **Completar a sílaba**: escolher a sílaba que falta na palavra.
  - **Ordenar a frase**: arrastar as palavras para formar a frase na ordem correta.
- **Pontuação e níveis**: pontos por acertos e progressão de nível.
- **Medalhas**: conquistas por quantidade de atividades e pontos.
- **Relatório de desempenho**: resumo de atividades concluídas e desempenho por tipo de atividade.

Os dados são salvos no **localStorage** do navegador (por nome do usuário), permitindo acompanhar o progresso entre sessões. Nada é enviado à internet pelo aplicativo.

### PWA — ícones (opcional)

Para ícone na tela inicial ao instalar o app, adicione arquivos PNG (por exemplo **192×192** e **512×512**) e referencie-os no array `"icons"` do `manifest.json`.

## Estrutura do projeto

```
Projeto/
├── index.html           # Login (entrada do site)
├── manifest.json        # PWA: nome, tema, instalação
├── sw.js                # Service worker (cache para offline)
├── aluno/               # Fluxo do aluno
│   ├── index.html       # Menu do aluno
│   ├── atividades.html  # Lista de jogos
│   ├── conquistas.html
│   └── relatorio.html   # Meu desempenho
├── professor/           # Fluxo do professor
│   ├── index.html       # Menu pedagógico
│   ├── desempenho.html  # Tabela e exportação CSV
│   ├── visao.html       # KPIs e gráficos resumidos
│   └── ata.html
├── jogo/
│   └── index.html       # Tela única dos três jogos (?jogo=...)
├── css/
│   └── estilo.css
├── js/
│   ├── dados.js
│   ├── banco.js         # Seed de demonstração no localStorage
│   ├── icones.js
│   ├── desenvolvedor.js # Crédito / rodapé (texto único)
│   ├── jogos.js
│   └── app.js           # Login, rotas, persistência, relatórios
├── docs/                # Textos da proposta e diagramas (entrega acadêmica)
│   └── fluxo-alfatech.md
└── README.md
```

## Tecnologias

- HTML5, CSS3 e JavaScript (vanilla).
- Layout responsivo (computador, tablet e celular).
- Fonte: Nunito (Google Fonts).

## Objetivos (ODS)

- **ODS 4** – Educação de qualidade  
- **ODS 10** – Redução das desigualdades  

## Documentação acadêmica (Atividade Extensionista II)

- Proposta de Tema / Trabalho Final: `docs/PROPOSTA_TRABALHO_FINAL.md`
- Versão em texto simples (TXT): `docs/PROPOSTA_TRABALHO_FINAL.txt`
- Partes textuais (objetivos, metodologia, resultados e considerações): `docs/PARTES_TEXTUAIS_PROPOSTA.md`
- Diagrama de fluxo metodológico: `docs/fluxo-alfatech.md`
- Diagrama com datas (PlantUML): `docs/diagrama-metodologia.puml`
- Página local com cronograma visual: `docs/diagrama-metodologia.html`

---

*AlfaTech — Gabriel Matheus Rodrigues Vieira — Atividade Extensionista II — UNINTER — CST em Gestão da Tecnologia da Informação*
