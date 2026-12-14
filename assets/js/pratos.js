/* Ficha Técnica 360 · Fotos ilustrativas dos pratos (assets/img/pratos; créditos em creditos.html)
 * Expõe: FT.pratos.MODELOS, FT.pratos.modeloDe(item), FT.pratos.src(id)
 */
(function () {
  window.FT = window.FT || {};
  const MODELOS = [
    ['uramaki', 'Uramaki'], ['hossomaki', 'Hossomaki'], ['temaki', 'Temaki'], ['sashimi', 'Sashimi'], ['niguiri', 'Niguiri'],
    ['pizza-calabresa', 'Pizza de calabresa'], ['pizza-mussarela', 'Pizza de muçarela'], ['pizza-frango', 'Pizza de frango'],
    ['pizza-margherita', 'Pizza margherita'], ['pizza-chocolate', 'Pizza doce de chocolate'],
    ['burger', 'Hambúrguer com queijo'], ['burger-salada', 'Hambúrguer com salada'], ['burger-bacon', 'Hambúrguer com bacon'],
    ['fritas', 'Batata frita'], ['mandioca', 'Mandioca frita'],
    ['marmita-frango', 'Marmita de frango'], ['marmita-bife', 'Marmita de bife'], ['marmita-fit', 'Marmita fit'],
    ['prato-executivo', 'Prato executivo'], ['prato-bife', 'Bife acebolado com fritas'],
    ['ovo', 'Ovo frito'], ['lata', 'Bebida em lata'], ['limonada', 'Suco ou limonada']
  ].map(([id, nome]) => ({ id, nome }));
  const existe = id => MODELOS.some(m => m.id === id);

  /* Qual imagem combina com o item: o campo modelo3d da ficha ou, sem ele, o nome do prato */
  const REGRAS = [
    [/temaki/, 'temaki'], [/uramaki|calif[oó]rnia|filad[eé]lfia/, 'uramaki'], [/hoss?omaki|kappa|maki/, 'hossomaki'],
    [/sashimi/, 'sashimi'], [/ni[gq]u?iri|sushi/, 'niguiri'],
    [/pizza.*(chocolate|doce|brigadeiro|nutella|banana)/, 'pizza-chocolate'], [/margh?erita|marguerita/, 'pizza-margherita'],
    [/pizza.*frango|frango.*catupiry/, 'pizza-frango'], [/calabresa|pepperoni/, 'pizza-calabresa'], [/pizza|mu[çc]arela|mussarela/, 'pizza-mussarela'],
    [/marmita.*(bife|carne)/, 'marmita-bife'], [/marmita.*(fit|legume)/, 'marmita-fit'], [/marmita|quentinha/, 'marmita-frango'],
    [/bacon/, 'burger-bacon'], [/x-?salada|x-?tudo|salada/, 'burger-salada'], [/burger|x-|hamb[uú]rguer|lanche|sandu[ií]che/, 'burger'],
    [/mandioca|aipim|macaxeira/, 'mandioca'], [/bife|fil[eé]|picanha|alcatra|carne/, 'prato-bife'], [/batata|fritas/, 'fritas'],
    [/executivo|prato|almo[çc]o|\bpf\b|frango/, 'prato-executivo'], [/\bovo/, 'ovo'],
    [/refri|lata|cerveja|coca|guaran[aá]/, 'lata'], [/suco|limonada|drink|bebida|caipirinha/, 'limonada']
  ];
  function modeloDe(item) {
    if (!item || item.modelo3d === 'nenhum') return null;
    if (item.modelo3d && existe(item.modelo3d)) return item.modelo3d;
    const n = String(item.nome || '').toLowerCase();
    const r = REGRAS.find(([re]) => re.test(n));
    return r ? r[1] : null;
  }
  const src = id => existe(id) ? 'assets/img/pratos/' + id + '.webp' : null;

  FT.pratos = { MODELOS, modeloDe, src, existe };
})();
