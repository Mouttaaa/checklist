// Itens do checklist, iguais a ITENS-DO-CHECKLIST.md. O número é a identidade do item:
// pode reescrever o texto à vontade, mas não reaproveite nem troque números, senão as marcas salvas se perdem.
// '!' no fim = costuma ser esquecido (destaque).
(function () {
  // c1 a c11: os números já usados continuam com o mesmo sentido (c4 é o fck).
  const comum = (extra, notas = 'Inserir Legenda, Critério de Projeto e Notas') => ['Carimbo e notas', [
    ['c1', 'Conferir PAVIMENTO no carimbo'],
    ['c8', 'Conferir TÍTULO no carimbo'],
    ['c6', 'Conferir nome do CLIENTE no carimbo'],
    ['c9', 'Conferir REVISÃO no carimbo'],
    ['c10', 'Conferir DATA no carimbo'],
    ['c5', 'Conferir ENDEREÇO no carimbo'],
    ['c2', 'Conferir CONTEÚDO no carimbo'],
    ['c11', 'Conferir NUMERAÇÃO no carimbo'],
    ['c7', 'Conferir nome do DESENHISTA no carimbo'],
    ['c3', notas], ...(extra || [])]];
  const FCK = ['c4', 'Conferir fck (Blocos, Pilares e Vigas)'];

  const CATEGORIAS = [
    { id: 'fundacao-geral', nome: 'Fundação', grupos: [
      ['Planta e estacas', [
        [1, 'Conferir limite do terreno e nome da rua'],
        [2, 'Verificar posição dos textos e textos sobrepostos'],
        [3, 'Conferir quantidade de estacas e tipos'],
        [4, 'Conferir profundidade das estacas'],
        [5, 'Conferir diâmetro das estacas'],
        [6, 'Conferir consumo de concreto das estacas'],
        [7, 'Conferir fck e slump do concreto das estacas'],
        [8, 'Conferir foto da fundação e legenda'],
        [9, 'Verificar hachuras e cores das estacas'],
        [10, 'Conferir resumo de aço e armação das estacas']]],
      ['Carimbo', [
        [20, 'Conferir TÍTULO no carimbo'],
        [21, 'Conferir nome do CLIENTE no carimbo'],
        [22, 'Conferir REVISÃO no carimbo'],
        [23, 'Conferir DATA no carimbo'],
        [24, 'Conferir ENDEREÇO no carimbo'],
        [25, 'Conferir CONTEÚDO no carimbo'],
        [26, 'Conferir NUMERAÇÃO no carimbo'],
        [27, 'Conferir nome do DESENHISTA no carimbo']]]] },

    { id: 'formas', nome: 'Formas', porPav: true, grupos: [
      ['Planta', [
        [1, 'Aberturas representadas nas formas (shafts etc.) !'],
        [2, 'Conferir contraflechas !'],
        [3, 'Conferir Título'],
        [4, 'Conferir cotas internas e externas'],
        [5, 'Conferir níveis'],
        [6, 'Conferir espessura das lajes'],
        [7, 'Trocar o código das lajes para o padrão do escritório (LT, PTM, PTN; com B se bidirecional)'],
        [8, 'Verificar numeração de Pilares, Vigas e Lajes'],
        [9, 'Inserir Tabela fck (sempre + 5 MPa)'],
        [10, 'Aplicar a sinalização de fck dos pavimentos, em escala menor'],
        [11, 'Conferir perspectiva 3D'],
        [12, 'Inserir implantação do terreno']]],
      comum()] },

    { id: 'fundacao', nome: 'Blocos', opcional: true, grupos: [
      ['Blocos', [
        [1, 'Conferir quantidade de blocos com o pavimento'],
        [2, 'Alterar fck no resumo de aço para + 5 MPa do que estiver escrito']]],
      comum([FCK])] },

    { id: 'elevacoes', nome: 'Elevações', porPav: true, so: 'alvenaria', grupos: [
      ['Elevações', [
        [1, 'Ordenar elevações em ordem numérica'],
        [2, 'Retirar o detalhe de "Coxim não detalhado"'],
        [3, 'Alterar as cores das ferragens para uma cor mais visível (laranja, por exemplo)'],
        [4, 'Alterar a cor dos enchimentos de graute para verde (o mesmo do limite do terreno)'],
        [5, 'Alterar as cores das pastilhas para rosa'],
        [6, 'Nomes das paredes em ordem no conteúdo do carimbo']]],
      comum()] },

    { id: 'pilares', nome: 'Pilares', porPav: true, semAlv: true, grupos: [
      ['Detalhamento', [
        [1, 'Conferir quantidade de pilares com o pavimento'],
        [2, 'Conferir pavimento dos pilares'],
        [3, 'Alterar fck no resumo de aço para + 5 MPa do que estiver escrito'],
        [4, 'Verificar se os textos não estão sobrepostos']]],
      comum([FCK])] },

    { id: 'vigas', nome: 'Vigas', porPav: true, grupos: [
      ['Detalhamento', [
        [3, 'Verificar se os textos não estão sobrepostos !'],
        [1, 'Conferir organização dos textos dos detalhamentos'],
        [2, 'Inserir e conferir retângulos na armação dos arranques e esperas de pilar'],
        [4, 'Conferir nome das vigas com pavimento (ex.: V1, V100, V200)'],
        [5, 'Alterar fck no resumo de aço para + 5 MPa do que estiver escrito']]],
      comum([FCK])] },

    { id: 'escadas', nome: 'Escadas', porPav: true, grupos: [
      ['Planta e cortes', [
        [1, 'Numerar degraus na planta baixa e nos cortes'],
        [2, 'Verificar linhas de corte'],
        [3, 'Alterar a precisão das cotas das alturas dos degraus'],
        [4, 'Conferir nome das escadas com pavimento (ex.: E1, E100, E200)'],
        [5, 'Inserir perspectiva 3D com numeração']]],
      ['Detalhamento', [
        [6, 'Limpar a planta de detalhamento das armações'],
        [7, 'Verificar presença de enchimentos e detalhar, com linha de chamada'],
        [8, 'Verificar presença de VAR nas ferragens da escada'],
        [9, 'Conferir organização dos textos dos detalhamentos'],
        [10, 'Verificar se os textos não estão sobrepostos'],
        [11, 'Verificar fck no resumo de aço (+ 5 MPa do que estiver escrito)']]],
      comum()] },

    { id: 'piscinas', nome: 'Piscinas', grupos: [
      ['Planta baixa de armações', [
        [1, 'Verificar textos sobrepostos'],
        [2, 'Verificar armaduras sobrepostas'],
        [3, 'Conferir se os cortes estão na posição correta'],
        [4, 'Conferir textos das paredes (PAR1, PAR2 etc.)'],
        [5, 'Conferir fck no resumo de aço']]],
      ['Cortes da piscina', [
        [6, 'Verificar textos sobrepostos'],
        [7, 'Verificar armaduras sobrepostas'],
        [8, 'Conferir textos PAR'],
        [9, 'Conferir fck no resumo de aço']]],
      ['Armaduras positivas e negativas', [
        [10, 'Verificar textos sobrepostos'],
        [11, 'Verificar armaduras sobrepostas']]],
      comum()] },

    { id: 'lajes', nome: 'Lajes', porPav: true, grupos: [
      ['Projeto', [
        [1, 'Confirmar se existem aberturas de shafts !'],
        [2, 'Alterar altura de lajes no projeto de laje (bolinha da altura)'],
        [3, 'Conferir capa, treliça e intereixo'],
        [4, 'Conferir sentido das vigotas ou painéis'],
        [5, 'Verificar espaçamento e presença de nervuras de travamento'],
        [6, 'Verificar cargas pontuais e necessidade de vigotas justapostas ou treliça dupla (com painel)'],
        [7, 'Alterar textos das vigotas justapostas em projeto'],
        [8, 'Conferir se o nome dos panos de laje batem com a forma'],
        [9, 'Inserir Título nas plantas de Paginação e Ferragem'],
        [10, 'Verificar se os textos não estão sobrepostos']]],
      ['Detalhamento', [
        [11, 'Detalhamentos condizentes com o projeto'],
        [12, 'Alterar textos no detalhamento de vigota e vigotas justapostas'],
        [13, 'Conferir detalhes (escoramento, nervura, negativo de continuidade e de borda)'],
        [14, 'Conferir diâmetro das armaduras'],
        [15, 'Se for maciça, conferir organização dos textos do detalhamento']]],
      ['Tabelas', [
        [16, 'Conferir quantidade e tipo das telas (tabela e planta)'],
        [17, 'Conferir quantidade de vigotas e enchimento (EPS)'],
        [18, 'Conferir consumo de concreto'],
        [19, 'Verificar necessidade de alteração de ferragem (nó de cachorro) na tabela de aço'],
        [20, 'Inserir Tabela fck (sempre + 5 MPa, com o módulo do fck já somado)']]],
      comum()] },

    { id: 'cortes', nome: 'Cortes', grupos: [
      ['Cortes', [
        [1, 'Conferir quantidade de cortes'],
        [2, 'Verificar cortes'],
        [3, 'Verificar se cotas de níveis intermediários, patamares, vigas etc. foram movidas'],
        [4, 'Cotas inteiriças dos níveis na lateral direita'],
        [5, 'Sinalização de fck dos pavimentos na lateral direita'],
        [6, 'Cotas internas'],
        [7, 'Conferir cotas externas'],
        [8, 'Inserir perspectivas 3D'],
        [9, 'Conferir perspectiva 3D'],
        [10, 'Imagens 3D na última folha de cortes, se possível'],
        [11, 'Inserir QR Code (STL)'],
        [12, 'Emitir arquivo .STL']]],
      comum([], 'Inserir Critérios de Projeto')] },

    { id: 'emissao', nome: 'Emissão final', grupos: [
      ['Antes de emitir', [
        [1, 'Conferir número das folhas (sequenciadas)'],
        [2, 'Conferir revisão e data de emissão das folhas'],
        [3, 'Rodar APORDEM para verificar folhas duplicadas'],
        [4, 'Conferir CTB configurado'],
        [5, 'Configurar nomes para emissão dos PDFs (APnomes)']]]] },
  ];

  // Perfil de alvenaria estrutural: o que muda no pavimento. O que não aparece aqui fica igual.
  const cat = (id) => CATEGORIAS.find((c) => c.id === id);
  cat('formas').gruposAlv = [
    ['Planta de alvenaria', [
        ['a1', 'Conferir fiadas 1, 2 e 9'],
        ['a2', 'Cotar grautes'],
        ['a3', 'Conferir cotas externas'],
        ['a4', 'Verificar textos sobrepostos'],
        ['a5', 'Verificar sobreposição dos textos de paredes e dos indicadores de enchimento'],
        ['a6', 'Conferir eixos X e Y de acordo com a fundação'],
        ['a7', 'Conferir lajes e textos de laje de acordo com o tipo (LT, PTM, PTN)'],
        ['a8', 'Conferir lajes bidirecionais, se houver'],
        ['a9', 'Conferir indicadores de vazios (X)'],
        ['a10', 'Inserir terreno'],
        ['a11', 'Inserir imagem'],
        ['a12', 'Inserir corte esquemático'],
        ['a13', 'Inserir detalhamentos de alvenaria estrutural'],
        ['a14', 'Alterar MPa nos detalhamentos e tabelas'],
        ['a15', 'Verificar quais blocos estão na tabela de lista de materiais e na legenda de blocos']]],
    comum()];
  cat('lajes').gruposAlv = cat('lajes').grupos.map(([titulo, list]) => [titulo, [
    ...list.map(([n, t]) => (n === 13 ? [n, 'Conferir detalhes (escoramento, nervura, negativo de continuidade)'] : [n, t])),
    ...(titulo === 'Detalhamento' ? [['a1', 'Conferir negativos de borda: em alvenaria estrutural não há negativos de borda']] : []),
  ]]);

  if (typeof module !== 'undefined') module.exports = CATEGORIAS;
  else window.CATEGORIAS = CATEGORIAS;
})();
