(function () {
  const C = window.Core;
  const CHAVE = 'checklist.v1';
  const ILEGIVEL = 'Não consegui ler os projetos salvos neste navegador. Nada será gravado por cima; me chame para recuperar.';
  const $ = (id) => document.getElementById(id);

  // Todo texto entra como texto, nunca como HTML.
  function h(tag, attrs, ...filhos) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === false || v == null) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    el.append(...filhos.flat().filter((f) => f != null && f !== false && f !== ''));
    return el;
  }

  const aviso = (msg) => { $('aviso').textContent = msg || ''; $('aviso').hidden = !msg; };

  let dados = { atual: '', projetos: [] };
  let bloqueado = false;
  const anotando = new Set();

  function carregar() {
    let bruto = null;
    try {
      bruto = localStorage.getItem(CHAVE);
      if (!bruto) return;
      dados = C.loadData(bruto, dados.atual);
    } catch (e) {
      // Não sobrescrever o que não deu para ler.
      bloqueado = true;
      aviso(ILEGIVEL);
    }
  }

  function salvar() {
    if (bloqueado) return aviso(ILEGIVEL);
    try { localStorage.setItem(CHAVE, JSON.stringify(dados)); }
    catch (e) { aviso('Não foi possível salvar neste navegador. Use "Salvar arquivo" para não perder o que marcou.'); }
    gravarArquivos();
  }

  // Projeto aberto por dois cliques: cada mudança também vai para o arquivo de onde veio.
  // Só vale enquanto o app está aberto; abrindo o arquivo de novo, volta a valer.
  const arquivos = new Map(); // id do projeto -> { handle, gravado }
  let gravando = Promise.resolve(), espera = 0, avisoArquivo = false;
  function gravarArquivos() {
    if (!arquivos.size) return;
    clearTimeout(espera);
    espera = setTimeout(() => { gravando = gravando.then(gravar); }, 400);
  }
  async function gravar() {
    for (const [id, a] of arquivos) {
      const p = dados.projetos.find((x) => x.id === id);
      if (!p) { arquivos.delete(id); continue; }
      const texto = JSON.stringify(p, null, 2);
      if (texto === a.gravado) continue;
      try {
        const modo = { mode: 'readwrite' };
        if (await a.handle.queryPermission(modo) !== 'granted' && await a.handle.requestPermission(modo) !== 'granted') throw new Error('sem permissão');
        const w = await a.handle.createWritable();
        await w.write(texto);
        await w.close();
        a.gravado = texto;
        if (avisoArquivo) { avisoArquivo = false; aviso(''); }
      } catch (e) { aviso(`Não consegui gravar em "${a.handle.name}". Use "Salvar arquivo" para não perder o que marcou.`); avisoArquivo = true; }
    }
  }

  const atual = () => dados.projetos.find((p) => p.id === dados.atual) || dados.projetos[0];
  const rota = () => decodeURIComponent(location.hash.slice(1));
  const ir = (r) => { if (rota() === r) render(); else location.hash = r; };

  let pavAtual = '';

  function resumo(p, lista) {
    const n = C.count(p, lista);
    return h('span', { class: 'conta' + (n.problema ? ' ruim' : n.falta || !n.total ? '' : ' ok') },
      !n.total ? 'sem itens' : n.problema ? `${n.problema} com problema` : n.falta ? `${n.total - n.falta}/${n.total}` : 'pronto');
  }

  // Uma aba por categoria; dentro dela, um pavimento de cada vez.
  function renderAbas(p, sheets, r, s) {
    const nav = $('nav');
    nav.hidden = !p || r === 'novo' || r === 'editar' || r === 'projetos';
    if (nav.hidden) return nav.replaceChildren();
    const aba = (alvo, nome, ativa, extra) => h('a', { href: '#' + alvo, 'aria-current': ativa && 'page' }, h('span', null, nome), extra);
    const abas = C.CATEGORIAS.map((c) => {
      const dela = sheets.filter((x) => x.cat === c.id);
      if (!dela.length) return null;
      const destino = dela.find((x) => x.pavId === pavAtual) || dela[0];
      return aba(destino.id, c.nome, s && s.cat === c.id, resumo(p, dela.flatMap(C.items)));
    });
    const falta = C.missing(p).length;
    nav.replaceChildren(...abas.filter(Boolean), aba('pendencias', 'Pendências', !s, h('span', { class: 'conta' + (falta ? '' : ' ok') }, falta ? String(falta) : 'pronto')));
  }

  function dica(p, s, item) {
    const n = item.key.split('.').pop();
    if (n === 'c1') return s.pav && `Pavimento: ${s.pav} (Nível ${s.nivel || 'XXX'})`;
    if (n === 'c5') return p.endereco && `Endereço: ${p.endereco}`;
    if (n === 'c6') return p.cliente && `Cliente: ${p.cliente}`;
    if (n === 'c7') return p.desenhista && `Desenhista: ${p.desenhista}`;
    if (s.cat === 'formas' && n === '7') return 'Ex.: "Laje treliçada H30" vira "LT30 • 24+6"';
  }

  function linha(p, s, item) {
    const st = C.status(p, item.key);
    const nota = (p.marcas[item.key] && p.marcas[item.key].nota) || '';
    const d = dica(p, s, item);
    const marcar = (v) => { C.mark(p, item.key, st === v ? '' : v); if (v === 'problema' && st !== v) anotando.add(item.key); salvar(); render(); };
    const acao = (v, rotulo) => h('button', { type: 'button', class: 'acao', id: `${item.key}-${v}`, 'data-s': v, 'aria-pressed': String(st === v), onclick: () => marcar(v) }, rotulo);
    return h('li', { 'data-status': st, class: item.alerta && st !== 'feito' && st !== 'na' && 'alerta' },
      h('label', { class: 'item' },
        h('input', { type: 'checkbox', id: `${item.key}-feito`, checked: st === 'feito', onchange: () => marcar('feito') }),
        h('span', { class: 'texto' }, item.texto, d && h('span', { class: 'dica' }, d))),
      h('div', { class: 'acoes-item', role: 'group', 'aria-label': item.texto },
        acao('problema', 'Problema'), acao('na', 'Não se aplica'),
        h('button', { type: 'button', class: 'acao', id: `${item.key}-anotar`, onclick: () => {
          const aberta = document.getElementById(`${item.key}-nota`);
          if (aberta && !aberta.value.trim()) { anotando.delete(item.key); aberta.remove(); return; }
          anotando.add(item.key); render(); document.getElementById(`${item.key}-nota`).focus();
        } }, 'Anotar')),
      (nota || anotando.has(item.key)) && h('textarea', {
        id: `${item.key}-nota`, 'aria-label': `Anotação: ${item.texto}`, placeholder: 'Anotação',
        oninput: (e) => { C.note(p, item.key, e.target.value); salvar(); },
      }, nota));
  }

  // Grupos recolhidos ficam guardados: a tela é redesenhada a cada marcação.
  let fechados = new Set();
  try { fechados = new Set(JSON.parse(localStorage.getItem('checklist.fechados'))); } catch (e) { /* começa tudo aberto */ }
  const recolher = (chave, fechado) => {
    fechados[fechado ? 'add' : 'delete'](chave);
    try { localStorage.setItem('checklist.fechados', JSON.stringify([...fechados])); } catch (e) { /* vale só agora */ }
  };
  const grupo = (p, s, g) => {
    const chave = `${s.id}|${g.titulo}`;
    return h('details', { class: 'grupo', open: !fechados.has(chave), ontoggle: (e) => recolher(chave, !e.target.open) },
      h('summary', null, h('h2', null, g.titulo), ' ', resumo(p, g.items)),
      h('ul', null, g.items.map((i) => linha(p, s, i))));
  };

  function telaPrancha(p, s, sheets) {
    const lista = C.items(s);
    const n = C.count(p, lista);
    const soNa = n.na === n.total;
    const pisos = sheets.filter((x) => x.cat === s.cat && x.pavId);
    const alv = new Set(p.pavimentos.filter((v) => v.sistema === 'alvenaria').map((v) => v.id));
    return [
      h('h1', { class: 'visually-hidden' }, s.pav ? `${s.titulo}, ${s.pav}` : s.titulo),
      h('div', { class: 'barra' },
        h('div', { class: 'pisos' }, pisos.map((x) => h('a', { href: '#' + x.id, 'aria-current': x.id === s.id && 'page' }, x.pav, alv.has(x.pavId) && ' (alvenaria)', ' ', resumo(p, C.items(x))))),
        lista.length > 0 && h('button', { type: 'button', class: 'acao', id: 'na-tudo', onclick: () => {
          for (const i of lista) {
            if (soNa) C.mark(p, i.key, '');
            else if (!C.status(p, i.key)) C.mark(p, i.key, 'na');
          }
          salvar(); render();
        } }, soNa ? 'Desfazer "não se aplica"' : 'Nada disso se aplica')),
      !lista.length && h('p', { class: 'vazio' }, 'Ainda sem itens nesta aba. Passe a lista para incluirmos.'),
      lista.length > 0 && h('div', { class: 'folha' }, s.grupos.map((g) => grupo(p, s, g))),
    ];
  }

  // Alguns navegadores não sugerem o nome do PDF: copia para colar no campo.
  function imprimir() {
    const nome = C.pdfName(atual());
    if (navigator.clipboard) navigator.clipboard.writeText(nome.replace(/\.pdf$/, '')).catch(() => {});
    print();
  }

  function telaRelatorio(p) {
    const grupos = C.report(p);
    const sem = C.unmarked(p);
    const dados = [['Projeto', p.nome], ['Cliente', p.cliente], ['Endereço', p.endereco], ['Desenhista', p.desenhista], ['Data', new Date().toLocaleDateString('pt-BR')]];
    return [
      h('div', { class: 'barra so-tela' },
        h('a', { href: '#pendencias' }, 'Voltar'),
        h('span', { class: 'dica' }, `Nome do arquivo: ${C.pdfName(p)} (copiado ao imprimir; se o campo vier vazio, cole)`),
        h('button', { type: 'button', class: 'primario', onclick: imprimir }, 'Imprimir ou salvar PDF')),
      sem.length > 0 && h('div', { class: 'aviso-pdf so-tela', role: 'alert' },
        h('strong', null, 'Ainda há caixas sem marcar. O PDF só mostra o que já foi marcado ou anotado.'),
        h('div', { class: 'grupos-pav' }, [...new Set(sem.map((x) => x.sheet.pav))].map((pav) => h('section', null,
          h('h2', null, pav || 'Projeto todo'),
          h('ul', null, sem.filter((x) => x.sheet.pav === pav).map((x) => h('li', null, h('a', { href: '#' + x.sheet.id },
            h('span', null, x.sheet.titulo), h('span', { class: 'conta' }, x.falta === 1 ? '1 caixa' : `${x.falta} caixas`))))))))),
      h('div', { class: 'folha relatorio' },
        h('h1', null, 'Relatório de correções'),
        dados.filter((d) => d[1]).map(([k, v]) => h('div', { class: 'ficha' }, `${k}: ${v}`)),
        grupos.length === 0 && h('p', null, 'Nenhuma correção apontada.'),
        grupos.map((g) => h('section', null,
          h('h2', null, g.sheet.pav ? `${g.sheet.titulo}, ${g.sheet.pav}` : g.sheet.titulo),
          h('ul', null, g.itens.map((i) => h('li', null,
            h('strong', null, i.texto),
            i.nota && h('p', { class: 'nota' }, i.nota))))))),
    ];
  }

  function telaPendencias(p, sheets) {
    const falta = C.missing(p);
    const nome = (x) => (x.pav ? `${x.titulo}, ${x.pav}` : x.titulo);
    const bloco = (titulo, filhos) => filhos.length > 0 && h('section', null, h('h2', null, titulo), h('ul', null, filhos));
    const item = (i, onde) => h('li', { 'data-status': C.status(p, i.key), class: i.alerta && 'alerta' },
      h('a', { href: '#' + i.sheet.id }, i.texto, h('span', { class: 'dica' }, onde)));
    const problemas = falta.filter((i) => C.status(p, i.key) === 'problema');
    const esquecidos = falta.filter((i) => i.alerta && C.status(p, i.key) !== 'problema');
    const porAba = sheets.filter((x) => C.count(p, C.items(x)).falta);
    const res = C.summary(p);
    const barra = (n) => h('progress', { max: 100, value: n.pct, 'aria-label': `${n.pct}% conferido` });
    const linhaRes = (n, nomeLinha) => h('li', { class: 'linha-prog' },
      h('span', null, nomeLinha), barra(n),
      h('span', { class: 'conta' + (n.problema ? ' ruim' : '') }, `${n.pct}%` + (n.problema ? `, ${n.problema} com problema` : '')));
    return [
      h('h1', { class: 'visually-hidden' }, 'Pendências para emitir'),
      res.total.total > 0 && h('div', { class: 'folha resumo' }, h('section', null, h('h2', null, `Resumo: ${res.total.pct}% conferido`),
        h('ul', null, res.cats.map((c) => linhaRes(c, c.nome))))),
      falta.length === 0
        ? h('div', { class: 'vazio' }, h('p', null, sheets.length ? 'Nada pendente. Pode emitir.' : 'Este projeto não tem nenhuma prancha marcada. Use "Editar" para escolher.'))
        : h('div', { class: 'folha' },
          bloco('Com problema', problemas.map((i) => {
            const nota = p.marcas[i.key].nota;
            return item(i, nome(i.sheet) + (nota ? `: ${nota}` : ''));
          })),
          bloco('Não esquecer', esquecidos.map((i) => item(i, nome(i.sheet)))),
          bloco('Falta marcar', porAba.map((x) => {
            const q = C.count(p, C.items(x)).falta;
            return h('li', null, h('a', { href: '#' + x.id, class: 'linha-resumo' }, h('span', null, nome(x)), h('span', { class: 'conta' }, q === 1 ? '1 item' : `${q} itens`)));
          }))),
    ];
  }

  let busca = '';
  function telaProjetos() {
    const lista = h('div');
    const linhaProj = (p) => {
      const { total } = C.summary(p);
      return h('li', { class: 'linha-proj' },
        h('button', { type: 'button', class: 'abrir', 'aria-current': p === atual() && 'true', onclick: () => { dados.atual = p.id; salvar(); pavAtual = ''; ir(''); } }, p.nome),
        h('span', { class: 'conta' }, `${total.pct}% conferido`),
        h('span', { class: 'conta ruim' }, total.problema ? `${total.problema} com problema` : ''),
        h('span', { class: 'conta' }, C.when(p.mexido, Date.now())),
        h('button', { type: 'button', class: 'acao', id: `arq-${p.id}`, 'aria-label': `${p.arquivado ? 'Desarquivar' : 'Arquivar'} ${p.nome}`, onclick: () => {
          if (p.arquivado) delete p.arquivado; else p.arquivado = true;
          salvar(); desenhar();
        } }, p.arquivado ? 'Desarquivar' : 'Arquivar'));
    };
    // só a lista é redesenhada, para a busca não perder o cursor
    let abertos = false;
    const desenhar = () => {
      const r = C.projectList(dados.projetos, busca);
      lista.replaceChildren(...[
        r.grupos.map((g) => h('section', null, h('h2', null, g.cliente), h('ul', null, g.projetos.map(linhaProj)))),
        r.arquivados.length > 0 && h('details', { class: 'grupo', open: abertos || busca !== '', ontoggle: (e) => { if (busca === '') abertos = e.target.open; } },
          h('summary', null, h('h2', null, `Arquivados (${r.arquivados.length})`)), h('ul', null, r.arquivados.map(linhaProj))),
        !r.grupos.length && !r.arquivados.length && h('p', { class: 'sem-achado' }, 'Nenhum projeto com esse nome, cliente ou endereço.'),
      ].flat().filter(Boolean));
    };
    desenhar();
    return [
      h('div', { class: 'barra' }, h('h1', null, 'Projetos'),
        h('input', { type: 'search', id: 'busca', value: busca, placeholder: 'Buscar por nome, cliente ou endereço', 'aria-label': 'Buscar projeto', autocomplete: 'off',
          oninput: (e) => { busca = e.target.value; desenhar(); } })),
      h('div', { class: 'folha' }, lista),
    ];
  }

  function telaForm(p) {
    const campo = (nome, rotulo, extra) => h('label', { class: 'campo' }, rotulo, h('input', { name: nome, value: p ? p[nome] : '', autocomplete: 'off', ...extra }));
    const pavs = h('div', { class: 'campo' });
    const addPav = (nome, id, sistema, nivel) => {
      const row = h('div', { class: 'linha' },
        h('input', { name: 'pav', value: nome, 'data-id': id, 'aria-label': 'Nome do pavimento', autocomplete: 'off' }),
        h('input', { name: 'nivel', value: nivel || '', placeholder: 'Nível', 'aria-label': 'Nível do pavimento', autocomplete: 'off' }),
        h('select', { name: 'sistema', 'aria-label': 'Sistema do pavimento' },
          h('option', { value: 'concreto' }, 'Concreto armado'),
          h('option', { value: 'alvenaria', selected: sistema === 'alvenaria' }, 'Alvenaria estrutural')),
        h('button', { type: 'button', onclick: () => row.remove() }, 'Remover'));
      pavs.append(row);
      return row;
    };
    (p ? p.pavimentos : [{ nome: 'Térreo' }, { nome: '1º Pavimento' }]).forEach((v) => addPav(v.nome, v.id || '', v.sistema, v.nivel));

    const marcadas = p ? p.categorias : C.CATEGORIAS.filter((c) => !c.opcional && c.id !== 'piscinas').map((c) => c.id);

    function enviar(e) {
      e.preventDefault();
      const f = e.target;
      const linhas = [...pavs.querySelectorAll('input[name="pav"]')].filter((i) => i.value.trim());
      const d = {
        nome: f.elements.nome.value.trim(), cliente: f.elements.cliente.value.trim(), endereco: f.elements.endereco.value.trim(),
        desenhista: f.elements.desenhista.value.trim(),
        categorias: [...f.querySelectorAll('[name="cat"]:checked')].map((i) => i.value),
      };
      if (!d.nome) return f.elements.nome.focus();
      const sistemas = linhas.map((i) => i.parentElement.querySelector('select').value);
      const niveis = linhas.map((i) => i.parentElement.querySelector('[name="nivel"]').value);
      if (p) {
        const ficam = new Set(linhas.map((i) => i.dataset.id));
        const saem = p.pavimentos.filter((v) => !ficam.has(v.id) && Object.keys(p.marcas).some((k) => k.startsWith(v.id + '.')));
        if (saem.length && !confirm(`Remover ${saem.map((v) => v.nome).join(', ')} apaga o que foi marcado nesse(s) pavimento(s). Continuar?`)) return;
        if (!C.editProject(dados, p.id, d, linhas.map((i) => i.value.trim()), linhas.map((i) => i.dataset.id || null), sistemas, niveis)) {
          return aviso('Este projeto foi excluído em outra aba. Nada foi gravado.');
        }
      } else {
        const novo = C.newProject({ ...d, pavimentos: linhas.map((i) => i.value.trim()), sistemas, niveis });
        dados.projetos.push(novo);
        dados.atual = novo.id;
      }
      salvar();
      ir('');
    }

    return [
      h('div', { class: 'cabeca' }, h('h1', null, p ? 'Editar projeto' : 'Novo projeto')),
      h('form', { onsubmit: enviar },
        campo('nome', 'Nome do projeto', { required: true }),
        campo('cliente', 'Cliente'),
        campo('endereco', 'Endereço'),
        campo('desenhista', 'Desenhista'),
        h('fieldset', null, h('legend', null, 'Pavimentos'), pavs,
          h('button', { type: 'button', onclick: () => addPav('', '').querySelector('input').focus() }, 'Adicionar pavimento')),
        h('fieldset', null, h('legend', null, 'O que este projeto tem'),
          C.CATEGORIAS.filter((c) => !c.so).map((c) => h('label', { class: 'check' }, h('input', { type: 'checkbox', name: 'cat', value: c.id, checked: marcadas.includes(c.id) }), c.nome))),
        h('div', { class: 'botoes' },
          h('button', { type: 'submit', class: 'primario' }, p ? 'Salvar alterações' : 'Criar checklist'),
          h('button', { type: 'button', onclick: () => ir('') }, 'Cancelar'),
          p && h('button', { type: 'button', class: 'perigo', onclick: () => {
            if (!confirm(`Excluir o projeto "${p.nome}" deste navegador? Sem um arquivo salvo, não tem como recuperar.`)) return;
            dados.projetos = dados.projetos.filter((x) => x.id !== p.id);
            dados.atual = '';
            salvar();
            ir('');
          } }, 'Excluir projeto'))),
    ];
  }

  function render() {
    const p = atual();
    const sheets = p ? C.sheets(p) : [];
    const r = rota() || (sheets[0] ? sheets[0].id : 'pendencias');
    const s = sheets.find((x) => x.id === r);
    if (s && s.pavId) pavAtual = s.pavId;
    const foco = document.activeElement && document.activeElement.id;

    $('projeto').textContent = p ? `${p.nome} ▾` : '';
    $('projeto').hidden = !p;
    $('editar').hidden = $('exportar').hidden = $('pdf').hidden = !p || r === 'projetos';
    renderAbas(p, sheets, r, s);

    let tela;
    if (r === 'novo') tela = telaForm(null);
    else if (r === 'editar' && p) tela = telaForm(p);
    else if (!p) tela = [h('div', { class: 'vazio' }, h('h1', null, 'Nenhum projeto ainda'),
      h('p', null, 'Crie o projeto uma vez e escolha os pavimentos; a lista se monta sozinha. Para continuar um checklist salvo, use "Abrir arquivo".'),
      h('button', { type: 'button', class: 'primario', onclick: () => ir('novo') }, 'Criar o primeiro projeto'))];
    else if (r === 'projetos') tela = telaProjetos();
    else if (r === 'relatorio') tela = telaRelatorio(p);
    else tela = s ? telaPrancha(p, s, sheets) : telaPendencias(p, sheets);
    // o navegador usa o título da página como nome do PDF
    document.title = p && r === 'relatorio' ? C.pdfName(p).replace(/\.pdf$/, "") : 'Checklist de Projetos';
    $('main').replaceChildren(...tela.filter(Boolean));
    if (foco && $(foco)) $(foco).focus({ preventScroll: true });
  }

  $('versao').textContent = `v${C.VERSOES[0].v}`;
  $('novidades').replaceChildren(h('div', null,
    // Fechar fica em cima: a janela foca o primeiro botão e rolaria até ele.
    h('header', null, h('h2', { id: 'novidades-titulo' }, 'Atualizações do app'),
      h('button', { type: 'button', class: 'primario', onclick: () => $('novidades').close() }, 'Fechar')),
    C.VERSOES.map((x) => h('section', null,
      h('h3', null, `v${x.v} `, h('span', { class: 'conta' }, x.data)),
      h('ul', null, x.mudancas.map((m) => h('li', null, m)))))));
  $('versao').onclick = () => $('novidades').showModal();
  // clique no fundo escurecido também fecha
  $('novidades').onclick = (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); };
  $('projeto').onclick = () => ir('projetos');
  $('novo').onclick = () => ir('novo');
  $('editar').onclick = () => ir('editar');
  $('pdf').onclick = () => ir('relatorio');
  $('importar').onclick = () => $('arquivo').click();

  $('exportar').onclick = () => {
    const p = atual();
    const url = URL.createObjectURL(new Blob([JSON.stringify(p, null, 2)], { type: 'application/json' }));
    h('a', { href: url, download: `checklist - ${p.nome.replace(/[\\/:*?"<>|]/g, '-')}.checklist` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  async function abrir(file, handle) {
    try {
      const p = C.parseProject(await file.text());
      const i = dados.projetos.findIndex((x) => x.id === p.id);
      if (i >= 0 && !confirm(`"${dados.projetos[i].nome}" já está aqui. Substituir pelo que está no arquivo?`)) return;
      if (i >= 0) dados.projetos[i] = p;
      else dados.projetos.push(p);
      dados.atual = p.id;
      if (handle) arquivos.set(p.id, { handle, gravado: JSON.stringify(p, null, 2) });
      aviso('');
      salvar();
      ir('');
    } catch (err) {
      aviso(`Não consegui abrir "${file.name}": não é um arquivo de checklist.`);
    }
  }
  $('arquivo').onchange = (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (file) abrir(file);
  };

  // Caixa de anotação sem nada escrito fecha ao clicar fora do item dela.
  // Depois do clique, para a lista não se mexer embaixo do mouse.
  const fecharVazias = (e) => {
    const li = e.target.closest('li');
    const clicado = li && li.querySelector('[id$="-anotar"]');
    for (const t of $('main').querySelectorAll('li textarea')) {
      const key = t.id.replace(/-nota$/, '');
      if (t.value.trim() || t === document.activeElement || (clicado && clicado.id === `${key}-anotar`)) continue;
      anotando.delete(key);
      t.remove();
    }
  };
  addEventListener('click', fecharVazias);

  addEventListener('hashchange', () => { anotando.clear(); render(); scrollTo(0, 0); $('main').focus({ preventScroll: true }); });
  // Outra aba gravou: relê, para não apagar o que ela fez.
  addEventListener('storage', (e) => { if (e.key === CHAVE) { carregar(); if (!['novo', 'editar'].includes(rota())) render(); } });

  // Claro por padrão; a escolha fica neste computador.
  const tema = (t) => {
    document.documentElement.dataset.theme = t;
    $('tema').textContent = t === 'dark' ? 'Tema claro' : 'Tema escuro';
  };
  try { tema(localStorage.getItem('checklist.tema') === 'dark' ? 'dark' : 'light'); } catch (e) { tema('light'); }
  $('tema').onclick = () => {
    const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    tema(t);
    try { localStorage.setItem('checklist.tema', t); } catch (e) { /* sem armazenamento: vale só agora */ }
  };

  // O Edge e o Chrome nem sempre mostram o ícone de instalar, por isso o botão na página.
  let convite = null;
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); convite = e; });
  addEventListener('appinstalled', () => { $('instalar').hidden = true; });
  $('instalar').hidden = location.protocol === 'file:' || matchMedia('(display-mode: standalone)').matches;
  $('instalar').onclick = () => {
    if (!convite) return alert('O navegador não abriu a instalação sozinho. Se o app já está instalado, procure "Checklist" no menu Iniciar.\n\nNo Edge: menu "..." > Aplicativos > Instalar este site como um aplicativo.\nNo Chrome: menu "⋮" > Transmitir, salvar e compartilhar > Instalar página como app.\nO Opera não instala.');
    convite.prompt();
    convite = null; // cada convite só vale uma vez
  };

  carregar();
  render();
  // só existe no site publicado; aberto direto do disco não há o que instalar
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js');
  // Dois cliques num .checklist, com o app instalado (Edge ou Chrome).
  if (window.launchQueue) launchQueue.setConsumer(async ({ files }) => {
    for (const f of files || []) await abrir(await f.getFile(), f);
  });
})();
