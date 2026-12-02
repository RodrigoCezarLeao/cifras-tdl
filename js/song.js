(function (root) {
  function line() {
    var parts = [];
    for (var i = 0; i < arguments.length; i += 2) {
      var chords = arguments[i];
      var list = chords ? [].concat(chords).filter(Boolean) : [];
      parts.push({ chords: list, text: arguments[i + 1] || '' });
    }
    return { parts: parts };
  }

  function copy(items) {
    return JSON.parse(JSON.stringify(items));
  }

  var verse = [
    line('G', 'Meu Jesus,', 'D', 'Salvador'),
    line('Em', 'Outro igual', 'D', 'não', 'C', 'há'),
    { gap: true },
    line('C', 'Todos os dias quero', 'G', 'louvar'),
    line('Em', 'As maravilhas', 'C', 'de teu', 'D', 'amor'),
    { gap: true },
    line('G', 'Consolo,', 'D', 'abrigo'),
    line('Em', 'Força e refúgio', 'D', 'é o', 'C', 'Senhor'),
    { gap: true },
    line('', 'Com todo o meu', 'G', 'ser'),
    line('C', 'Com tudo o que', 'G', 'sou'),
    line('Em', 'Sempre te', ['C', 'D'], 'adorarei')
  ];

  var chorus = [
    line('G', 'Aclame ao Senhor', 'Em', 'toda a Terra', 'C', 'e', 'D', 'cantemos'),
    line('G', 'Poder, majestade', 'Em', 'e louvores', 'C', 'ao', 'D', 'Rei'),
    line('Em', 'Montanhas se prostrem', 'G', 'e rujam', 'C', 'os mares'),
    line('D', 'Ao som', 'C', 'de teu', 'D', 'nome'),
    { gap: true },
    line('G', 'Alegre te louvo', 'Em', 'por teus', 'C', 'grandes', 'D', 'feitos'),
    line('G', 'Firmado estarei,', 'Em', 'sempre te', ['C', 'D'], 'amarei'),
    line('Em', 'Incomparáveis', 'G', 'são tuas', 'C', 'promessas', 'G', 'pra mim')
  ];

  var final = [
    line('Em', 'Incomparáveis', 'G', 'são tuas', 'C', 'promessas'),
    line('Em', 'Incomparáveis', 'G', 'são tuas', 'C', 'promessas'),
    line('Em', 'Incomparáveis', 'G', 'são tuas', 'C', 'promessas', 'G', 'pra mim')
  ];

  function preTu(lastChord) {
    return [
      line('Em', 'Dá-me de beber', 'D', 'pois tenho sede'),
      line('G', 'Não quero mais buscar em outras'),
      line('D', 'Fontes'),
      line('Em', 'Não precisarei', 'D', 'aqui voltar'),
      line('G', 'Pra minha sede saciar'),
      line(lastChord, 'Uma vez que eu já ouvi teu falar')
    ];
  }

  function chorusTu(endChord, thirdChord) {
    return [
      line('D', "Tu és, por quem a minh'alma", endChord, 'esperou'),
      line(thirdChord, 'A fonte da vida que me encontrou'),
      line('', 'És o Dom de Deus'),
      line('G', 'O Messias,', 'A', 'o meu Salvador')
    ];
  }

  var versePoco = [
    line('Bm7', 'Junto ao poço', 'A/C#', 'estava eu'),
    line('G', 'Quando um homem judeu'),
    line('Bm7', 'Viu a sede', 'A/C#', 'que havia', 'G', 'em mim'),
    line('Bm7', 'Sem me ouvir'),
    line('A/C#', 'Conheceu', 'G', 'e me ofereceu'),
    line('Bm7', 'Uma água', 'A/C#', 'que jorra', 'G', 'sem fim')
  ];

  var versePocoEm = [
    line('Bm7', 'Junto ao poço', 'A/C#', 'estava eu'),
    line('G', 'Quando um homem', 'Em', 'judeu'),
    line('Bm7', 'Viu a sede', 'A/C#', 'que havia', 'G', 'em mim'),
    line('Bm7', 'Sem me ouvir'),
    line('A/C#', 'Conheceu', 'G', 'e me', 'Em', 'ofereceu'),
    line('Bm7', 'Uma água', 'A/C#', 'que jorra', 'G', 'sem fim')
  ];

  var aguas = [
    line('D', 'Quero beber do teu rio, Senhor'),
    line('G', 'Sacia minha', 'D', 'sede,', 'Em', 'lava o meu', 'A', 'interior'),
    line('Bm7', 'Eu quero fluir', 'G', 'em tuas águas'),
    line('Bm7', 'Eu quero beber', 'G', 'da tua fonte'),
    line('A', 'Fonte de águas vivas')
  ];

  var tuEs = [
    { section: 'Intro' },
    line(['Bm7', 'A/C#', 'G'], '')
  ].concat(
    [{ section: 'Primeira parte' }], copy(versePoco),
    [{ section: 'Pré-refrão' }], preTu('A'),
    [{ section: 'Refrão' }], chorusTu('G', 'Em'),
    [line(['Bm7', 'A/C#', 'G', 'Em'], ''), line(['Bm7', 'A/C#', 'G'], '')],
    [{ section: 'Primeira parte' }], copy(versePocoEm),
    [{ section: 'Pré-refrão' }], preTu('A'),
    [{ section: 'Refrão' }], copy(chorusTu('G', 'Em')), copy(chorusTu('G', 'Em')),
    [{ section: 'Pré-refrão' }], preTu('D'), preTu('A'),
    [{ section: 'Refrão' }], copy(chorusTu('G', 'Em')), copy(chorusTu('G', 'Em')),
    [{ section: 'Refrão — Águas purificadoras' }], copy(aguas), copy(aguas),
    [{ section: 'Refrão final' }],
    chorusTu('C', 'G').slice(0, 3).concat([line('Gm/Bb', 'O Messias,', 'A', 'o meu Salvador')]),
    chorusTu('C', 'G').slice(0, 3).concat([line('Gm/Bb', 'O Messias,', 'A', 'o meu Salvador')]),
    [
      line('D', "Tu és, por quem a minh'alma", 'G', 'esperou'),
      line('Em', 'A fonte da vida que me encontrou'),
      line('', 'És o Dom de Deus'),
      line('G', 'O Messias,', 'A', 'o meu', 'D', 'Salvador')
    ]
  );

  var SONGS = [
    {
      id: 'aclame-ao-senhor',
      title: 'Aclame ao Senhor',
      artist: 'Diante do Trono',
      version: 'Célula',
      key: 'G',
      capo: 0,
      lines: [{ section: 'Intro' }, line(['G', 'C', 'G', 'C'], '')]
        .concat([{ section: 'Primeira parte' }], copy(verse))
        .concat([{ section: 'Refrão' }], copy(chorus))
        .concat([{ section: 'Repete a primeira parte' }], copy(verse))
        .concat([{ section: 'Repete o refrão' }], copy(chorus))
        .concat([{ section: 'Final' }], copy(final))
    },
    {
      id: 'tu-es-aguas-purificadoras',
      title: 'Tu És / Águas Purificadoras',
      artist: 'Florianópolis House Of Prayer',
      version: 'Pot-pourri',
      key: 'D',
      capo: 0,
      lines: tuEs
    }
  ];

  root.CifrasSongs = SONGS;
  if (typeof module !== 'undefined' && module.exports) module.exports = SONGS;
})(typeof globalThis !== 'undefined' ? globalThis : this);
