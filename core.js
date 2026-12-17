// Regras do checklist, sem tela. Usado por ui.js no navegador e pelos testes no Node.
(function () {
  const CATEGORIAS = typeof module !== 'undefined' ? require('./items.js') : window.CATEGORIAS;
  const STATUS = ['feito', 'problema', 'na'];

  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const txt = (v) => (typeof v === 'string' ? v : '');

  // Só a alvenaria é guardada; pavimento sem `sistema` é concreto armado. Nível vazio não é guardado.
  const pavimento = (id, nome, sistema, nivel) => ({
    id, nome, ...(sistema === 'alvenaria' && { sistema }), ...(txt(nivel).trim() && { nivel: nivel.trim() }),
  });

  function newProject(d) {
    return {
      id: newId(), nome: txt(d.nome), cliente: txt(d.cliente), endereco: txt(d.endereco),
      desenhista: txt(d.desenhista),
      pavimentos: (d.pavimentos || []).map((nome, i) => pavimento(newId(), nome, (d.sistemas || [])[i], (d.niveis || [])[i])),
      categorias: [...(d.categorias || [])], marcas: {}, mexido: Date.now(),
    };
  }

  // ids[i] é o id do pavimento que ficou na posição i, ou null se for novo.
  function setFloors(p, nomes, ids, sistemas = [], niveis = []) {
    p.pavimentos = nomes.map((nome, i) => pavimento(ids[i] || newId(), nome, sistemas[i], niveis[i]));
    const ficam = new Set(p.pavimentos.map((v) => v.id + '.'));
    for (const k of Object.keys(p.marcas)) {
      const pav = k.slice(0, k.indexOf('.') + 1);
      if (pav !== '.' && !ficam.has(pav)) delete p.marcas[k];
    }
  }

  // Procura pelo id: a lista pode ter sido relida depois que o formulário abriu.
  function editProject(dados, id, d, nomes, ids, sistemas, niveis) {
    const p = dados.projetos.find((x) => x.id === id);
    if (!p) return false;
    Object.assign(p, d);
    setFloors(p, nomes, ids, sistemas, niveis);
    p.mexido = Date.now();
    return true;
  }

  // O que está gravado no navegador. `atual` é o projeto que esta aba já estava vendo.
  function loadData(json, atual) {
    const d = JSON.parse(json);
    const projetos = d.projetos.map((p) => parseProject(JSON.stringify(p)));
    return { atual: projetos.some((p) => p.id === atual) ? atual : d.atual, projetos };
  }

  function sheet(pav, c) {
    return {
      id: `${pav.id}.${c.id}`, pavId: pav.id, pav: pav.nome, nivel: pav.nivel || '', cat: c.id, titulo: c.nome,
      grupos: ((pav.sistema === 'alvenaria' && c.gruposAlv) || c.grupos).map(([titulo, list]) => ({
        titulo,
        items: list.map(([n, t]) => ({
          key: `${pav.id}.${c.id}.${n}`, texto: t.replace(/ !$/, ''), alerta: t.endsWith(' !'),
        })),
      })),
    };
  }

  function sheets(p) {
    const on = CATEGORIAS.filter((c) => p.categorias.includes(c.id));
    // a categoria só de alvenaria entra sozinha no pavimento de alvenaria, sem caixa no cadastro
    const doPav = (pav) => CATEGORIAS.filter((c) => c.porPav && (pav.sistema === 'alvenaria'
      ? !c.semAlv && (c.so === 'alvenaria' || p.categorias.includes(c.id))
      : !c.so && p.categorias.includes(c.id)));
    return [
      ...p.pavimentos.flatMap((pav) => doPav(pav).map((c) => sheet(pav, c))),
      ...on.filter((c) => !c.porPav).map((c) => sheet({ id: '', nome: '' }, c)),
    ];
  }

  const items = (s) => s.grupos.flatMap((g) => g.items);
  const status = (p, key) => (p.marcas[key] && p.marcas[key].status) || '';

  function setMark(p, key, field, value) {
    const m = { ...p.marcas[key], [field]: value };
    if (!m.status) delete m.status;
    if (!m.nota) delete m.nota;
    if (m.status || m.nota) p.marcas[key] = m;
    else delete p.marcas[key];
    p.mexido = Date.now();
  }
  const mark = (p, key, s) => setMark(p, key, 'status', STATUS.includes(s) ? s : '');
  const note = (p, key, t) => setMark(p, key, 'nota', txt(t));

  function count(p, list) {
    const n = { total: list.length, feito: 0, problema: 0, na: 0 };
    for (const i of list) if (status(p, i.key)) n[status(p, i.key)]++;
    n.falta = n.total - n.feito - n.na;
    return n;
  }

  // Quanto já foi conferido, por categoria (somando os pavimentos) e no projeto todo.
  function summary(p) {
    const pct = (n) => (n.total ? Math.round(((n.feito + n.na) / n.total) * 100) : 0);
    const soma = (list) => list.reduce((a, n) => { for (const k of ['total', 'feito', 'problema', 'na', 'falta']) a[k] += n[k]; return a; },
      { total: 0, feito: 0, problema: 0, na: 0, falta: 0 });
    const all = sheets(p);
    const cats = CATEGORIAS.map((c) => {
      const n = soma(all.filter((s) => s.cat === c.id).map((s) => count(p, items(s))));
      return { cat: c.id, nome: c.nome, ...n, pct: pct(n) };
    }).filter((c) => c.total);
    const t = soma(cats);
    return { cats, total: { ...t, pct: pct(t) } };
  }

  // O que impede a emissão: problemas, depois os muito esquecidos, depois o resto.
  function missing(p) {
    const rank = (i) => (status(p, i.key) === 'problema' ? 0 : i.alerta ? 1 : 2);
    return sheets(p)
      .flatMap((s) => items(s).map((i) => ({ ...i, sheet: s })))
      .filter((i) => !['feito', 'na'].includes(status(p, i.key)))
      .sort((a, b) => rank(a) - rank(b));
  }

  // Pranchas (por pavimento) que ainda têm caixas sem marcar.
  function unmarked(p) {
    return sheets(p).map((sheet) => ({ sheet, falta: items(sheet).filter((i) => !status(p, i.key)).length })).filter((x) => x.falta);
  }

  // Para quem vai corrigir: problemas e anotações ainda em aberto.
  function report(p) {
    return sheets(p).map((sheet) => ({
      sheet,
      itens: items(sheet)
        .map((i) => ({ texto: i.texto, status: status(p, i.key), nota: (p.marcas[i.key] && p.marcas[i.key].nota) || '' }))
        .filter((i) => i.status === 'problema' || (i.nota && !i.status)),
    })).filter((g) => g.itens.length);
  }

  // Nome sugerido para o PDF; tira o que o Windows não aceita em nome de arquivo.
  const pdfName = (p) => `Correções - ${p.nome.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim()}.pdf`;

  // Arquivo de fora: copia só o que é conhecido e do tipo certo.
  function parseProject(json) {
    const d = JSON.parse(json);
    const ok = d && typeof d.id === 'string' && d.id && typeof d.nome === 'string'
      && Array.isArray(d.pavimentos) && Array.isArray(d.categorias)
      && d.pavimentos.every((v) => v && typeof v.id === 'string' && typeof v.nome === 'string')
      && d.marcas && typeof d.marcas === 'object';
    if (!ok) throw new Error('não é um arquivo de checklist');
    const p = newProject({ ...d, pavimentos: [], categorias: CATEGORIAS.map((c) => c.id).filter((c) => d.categorias.includes(c)) });
    p.id = d.id;
    p.pavimentos = d.pavimentos.map((v) => pavimento(v.id, v.nome, v.sistema, v.nivel));
    for (const [key, m] of Object.entries(d.marcas)) {
      if (!m || key === '__proto__') continue;
      mark(p, key, m.status);
      note(p, key, m.nota);
    }
    p.mexido = Number(d.mexido) || 0; // ler o arquivo não conta como trabalhar nele
    if (d.arquivado === true) p.arquivado = true;
    return p;
  }

  const semAcento = (s) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

  // Tela de Projetos: agrupados por cliente, o mexido por último primeiro, arquivados à parte.
  function projectList(projetos, busca) {
    const q = semAcento(busca.trim());
    const achados = projetos.filter((p) => semAcento(`${p.nome} ${p.cliente} ${p.endereco}`).includes(q))
      .sort((a, b) => (b.mexido || 0) - (a.mexido || 0));
    const grupos = new Map();
    for (const p of achados.filter((x) => !x.arquivado)) {
      const cliente = p.cliente.trim() || 'Sem cliente';
      if (!grupos.has(cliente)) grupos.set(cliente, []);
      grupos.get(cliente).push(p);
    }
    return { grupos: [...grupos].map(([cliente, lista]) => ({ cliente, projetos: lista })), arquivados: achados.filter((p) => p.arquivado) };
  }

  function when(ts, agora) {
    if (!ts) return '';
    const dia = (t) => new Date(t).setHours(0, 0, 0, 0);
    const dias = Math.round((dia(agora) - dia(ts)) / 864e5);
    if (dias <= 0) return 'hoje';
    if (dias === 1) return 'ontem';
    return dias < 30 ? `há ${dias} dias` : new Date(ts).toLocaleDateString('pt-BR');
  }

  const api = { CATEGORIAS, newProject, setFloors, editProject, loadData, sheets, items, status, mark, note, count, unmarked, summary, missing, report, pdfName, parseProject, projectList, when };
  // Mostradas no botão da versão. A cada publicação entra uma no começo, em palavras de quem usa.
  api.VERSOES = [
    ['0.20', '17/12/2026', ['Projeto aberto com dois cliques no arquivo passa a se gravar nele sozinho, a cada marcação.']],
    ['0.19', '16/12/2026', ['"Salvar arquivo" gera um .checklist, que abre no app instalado com dois cliques. Os .json salvos antes abrem pelo "Abrir arquivo".']],
    ['0.18', '16/12/2026', ['Clicar de novo em Anotar fecha a caixa, se não tiver nada escrito.']],
    ['0.17', '16/12/2026', ['O número da versão aparece no topo; clicando, abre esta lista.']],
    ['0.16', '16/12/2026', ['Caixa de anotação sem nada escrito fecha sozinha.']],
    ['0.15', '16/12/2026', ['O carimbo deixou de pedir o título (menos na Fundação).', 'Conferir PAVIMENTO e NÍVEL no carimbo, com o nível informado no cadastro.', 'Corte esquemático com sinalização de fck nas Formas.']],
    ['0.14', '16/12/2026', ['Tela de Projetos: busca, grupos por cliente e arquivados.']],
    ['0.13', '16/12/2026', ['Alvenaria estrutural por pavimento, com a aba Elevações.']],
    ['0.12', '16/12/2026', ['Carimbo completo nas disciplinas.', 'Tema escuro.', 'Grupos de itens recolhíveis.']],
    ['0.11', '16/12/2026', ['Itens da Fundação: estacas e carimbo.']],
    ['0.10', '16/12/2026', ['Botão Instalar app.']],
    ['0.9', '16/12/2026', ['App instalável, que funciona sem internet.']],
    ['0.8', '15/12/2026', ['Aviso de caixas sem marcar ao gerar o PDF.']],
    ['0.7', '15/12/2026', ['Resumo do projeto na aba Pendências.']],
    ['0.6', '15/12/2026', ['Abas na ordem de execução do projeto.']],
    ['0.5', '14/12/2026', ['Relatório de correções em PDF.']],
    ['0.2', '14/12/2026', ['Primeira tela do checklist, por pavimento e categoria.']],
  ].map(([v, data, mudancas]) => ({ v, data, mudancas }));

  if (typeof module !== 'undefined') module.exports = api;
  else window.Core = api;
})();
