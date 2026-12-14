/* Ficha Técnica 360 · Recorte da TACO (Tabela Brasileira de Composição de Alimentos)
 * Fonte: NEPA/UNICAMP, TACO 4ª edição revisada e ampliada (2011).
 * Valores por 100 g de parte comestível, transcritos do conjunto de dados público
 * github.com/raulfdm/taco-api (references/csv: nutrients.csv e fatty-acids.csv).
 * null = campo vazio na base (pode ser traço, "não aplicável" ou "não analisado").
 * A TACO não traz açúcares totais nem açúcares adicionados.
 * Gorduras trans = soma dos isômeros 18:1t e 18:2t quando presentes na base.
 * Campos: [id, nome, kcal, carboidratos g, proteínas g, gorduras totais g,
 *          gorduras saturadas g, gorduras trans g, fibra alimentar g, sódio mg]
 */
(function () {
  const rows = [
    [4, 'Arroz, tipo 1, cru', 358, 78.8, 7.2, 0.3, 0.1, 0.0, 1.6, 1],
    [316, 'Salmão, sem pele, fresco, cru', 170, 0.0, 19.3, 9.7, 2.5, null, null, 64],
    [142, 'Pepino, cru', 10, 2.0, 0.9, 0.0, null, null, 1.1, 0],
    [593, 'Gergelim, semente', 584, 21.6, 21.2, 50.4, 7.8, null, 11.9, 3],
    [494, 'Açúcar, refinado', 387, 99.5, 0.3, 0.0, null, null, null, 12],
    [518, 'Shoyu', 61, 11.6, 3.3, 0.3, 0.0, null, null, 5024],
    [35, 'Farinha, de trigo', 360, 75.1, 9.8, 1.4, 0.3, 0.0, 2.3, 1],
    [463, 'Queijo, mozarela', 330, 3.0, 22.6, 25.2, 14.2, 0.86, null, 581],
    [157, 'Tomate, com semente, cru', 15, 3.1, 1.1, 0.2, null, null, 1.2, 1],
    [158, 'Tomate, extrato', 61, 15.0, 2.4, 0.2, null, null, 2.8, 498],
    [260, 'Azeite, de oliva, extra virgem', 884, null, null, 100.0, 14.9, null, null, null],
    [272, 'Óleo, de soja', 884, null, null, 100.0, 15.2, 0.5, null, null],
    [53, 'Pão, trigo, francês', 300, 58.6, 8.0, 3.1, 1.0, 0.37, 2.3, 648],
    [327, 'Carne, bovina, acém, moído, cru', 137, 0.0, 19.4, 5.9, 2.7, 0.1, null, 49],
    [467, 'Queijo, prato', 360, 1.9, 22.7, 29.1, 16.3, 0.87, null, 580],
    [77, 'Alface, americana, crua', 9, 1.7, 0.6, 0.1, null, null, 1.0, 7],
    [92, 'Batata, inglesa, crua', 64, 14.7, 1.8, 0.0, null, null, 1.2, 0],
    [524, 'Maionese, tradicional com ovos', 302, 7.9, 0.6, 30.5, 4.1, 0.17, null, 787],
    [562, 'Feijão, carioca, cru', 329, 61.2, 20.0, 1.3, 0.2, null, 18.4, 0],
    [409, 'Frango, peito, sem pele, cru', 119, 0.0, 21.5, 3.0, 1.1, 0.01, null, 56],
    [489, 'Ovo, de galinha, inteiro, cru', 143, 1.6, 13.0, 8.9, 2.6, null, null, 168],
    [110, 'Cenoura, crua', 34, 7.7, 1.3, 0.2, null, null, 3.2, 3],
    [107, 'Cebola, crua', 39, 8.9, 1.7, 0.1, null, null, 2.2, 1],
    [82, 'Alho, cru', 113, 23.9, 7.0, 0.2, null, null, 4.3, 5],
    [261, 'Manteiga, com sal', 726, 0.1, 0.4, 82.4, 49.2, 3.3, null, 579],
    [133, 'Manjericão, cru', 21, 3.6, 2.0, 0.4, 0.1, null, 3.3, 4],
    [514, 'Fermento, biológico, levedura, tablete', 90, 7.7, 17.0, 1.5, null, null, 4.2, 40],
    [278, 'Atum, fresco, cru', 118, 0.0, 25.7, 0.9, 0.5, 0.0, null, 30],
    [108, 'Cebolinha, crua', 20, 3.4, 1.9, 0.4, null, null, 3.6, 2],
    [447, 'Creme de Leite', 221, 4.5, 1.5, 22.5, 11.8, 0.63, null, 52],
    [495, 'Chocolate, ao leite', 540, 59.6, 7.2, 30.3, 17.5, 0.27, 2.2, 77],
    [163, 'Abacate, cru', 96, 6.0, 1.2, 8.4, 2.3, null, 6.3, 0],
    [231, 'Manga, Tommy Atkins, crua', 51, 12.8, 0.9, 0.2, 0.1, 0.0, 2.1, 0],
    [149, 'Repolho, branco, cru', 17, 3.9, 0.9, 0.1, null, null, 1.9, 4],
    [285, 'Camarão, Rio Grande, grande, cru', 47, 0.0, 10.0, 0.5, 0.1, 0.0, null, 201],
    [376, 'Carne, bovina, patinho, sem gordura, cru', 133, 0.0, 21.7, 4.5, 2.0, 0.08, null, 49],
    [517, 'Sal, grosso', null, null, null, null, null, null, null, 39943],
    [168, 'Açaí, polpa, congelada', 58, 6.2, 0.8, 3.9, 0.7, null, 2.6, 5],
    [182, 'Banana, prata, crua', 98, 26.0, 1.3, 0.1, null, null, 2.0, 0],
    [453, 'Leite, condensado', 313, 57.0, 7.7, 6.7, 4.2, 0.23, null, 94],
    [40, 'Macarrão, trigo, cru', 371, 77.9, 10.0, 1.3, null, null, 2.9, 7],
    [130, 'Mandioca, crua', 151, 36.2, 1.1, 0.3, 0.1, 0.0, 1.9, 2],
    [380, 'Carne, bovina, picanha, com gordura, crua', 213, 0.0, 18.8, 14.7, 6.1, 0.25, null, 38],
    [433, 'Porco, lombo, cru', 176, 0.0, 22.6, 8.8, 3.3, null, null, 53],
    [101, 'Brócolis, cru', 25, 4.0, 3.6, 0.3, 0.1, null, 2.9, 3],
    [220, 'Limão, tahiti, cru', 32, 11.1, 0.9, 0.1, null, null, 1.2, 1],
    [239, 'Morango, cru', 30, 6.8, 0.9, 0.3, null, null, 1.7, 0],
    [145, 'Pimentão, vermelho, cru', 23, 5.5, 1.0, 0.1, null, null, 1.6, 0],
    [144, 'Pimentão, verde, cru', 21, 4.9, 1.1, 0.2, null, null, 2.6, 0],
    [448, 'Iogurte, natural', 51, 1.9, 4.1, 3.0, 1.8, null, null, 52]
  ];
  const keys = ['kcal', 'carb', 'prot', 'gord', 'sat', 'trans', 'fibra', 'sodio'];
  const map = {};
  rows.forEach(r => {
    const o = { id: r[0], nome: r[1] };
    keys.forEach((k, i) => { o[k] = r[i + 2]; });
    map[r[0]] = o;
  });
  window.FT = window.FT || {};
  FT.TACO = {
    fonte: 'TACO 4ª ed. (NEPA/UNICAMP, 2011)',
    keys,
    lista: rows.map(r => map[r[0]]).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
    get: id => map[id] || null
  };
})();
