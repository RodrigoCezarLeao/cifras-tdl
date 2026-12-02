var assert = require('assert');
var music = require('./music');
var guitar = require('./guitar');
var songs = require('./song');

assert.strictEqual(music.transposeChord('G', 2, false), 'A');
assert.strictEqual(music.transposeChord('Em', 2, false), 'F#m');
assert.strictEqual(music.transposeChord('F', 1, false), 'F#');
assert.strictEqual(music.transposeChord('F', 1, true), 'Gb');
assert.strictEqual(music.transposeChord('Bb', 2, true), 'C');
assert.strictEqual(music.transposeChord('D/F#', 2, false), 'E/G#');
assert.strictEqual(music.transposeChord('F#m', 1, true), 'Gm');
assert.strictEqual(music.transposeChord('C', 1, true), 'Db');
assert.strictEqual(music.transposeChord('C', -1, false), 'B');
assert.strictEqual(music.parseChord('Salvador'), null);
assert.strictEqual(music.parseChord('Amor'), null);
assert.ok(music.parseChord('G7M'));
assert.ok(music.parseChord('E4'));

assert.deepStrictEqual(music.shapeOf('Em').frets, [0, 2, 2, 0, 0, 0]);
assert.deepStrictEqual(music.shapeOf('G').frets, [3, 2, 0, 0, 0, 3]);
assert.deepStrictEqual(music.shapeOf('F').frets, [1, 3, 3, 2, 1, 1]);
assert.deepStrictEqual(music.shapeOf('F#m').frets, [2, 4, 4, 2, 2, 2]);
assert.deepStrictEqual(music.shapeOf('B').frets, [-1, 2, 4, 4, 4, 2]);
assert.deepStrictEqual(music.shapeOf('Bb').frets, [-1, 1, 3, 3, 3, 1]);

var parsed = music.parseCifra([
  '[Intro] G C G C',
  '',
  '[Parte]',
  'G       D',
  'um      dois',
  'Em  D   C',
  'abc def ghi',
  'solta'
].join('\n'));

assert.strictEqual(parsed[0].section, 'Intro');
assert.deepStrictEqual(parsed[1].parts.map(function (p) { return p.chord; }), ['G', 'C', 'G', 'C']);
assert.strictEqual(parsed[2].section, 'Parte');
assert.deepStrictEqual(parsed[3].parts, [
  { chord: 'G', text: 'um' },
  { chord: 'D', text: 'dois' }
]);
assert.deepStrictEqual(parsed[4].parts, [
  { chord: 'Em', text: 'abc' },
  { chord: 'D', text: 'def' },
  { chord: 'C', text: 'ghi' }
]);
assert.strictEqual(parsed[5].text, 'solta');

var snapped = music.parseCifra('G' + ' '.repeat(12) + 'D\nMeu Jesus, Salvador');
assert.deepStrictEqual(snapped[0].parts, [
  { chord: 'G', text: 'Meu Jesus,' },
  { chord: 'D', text: 'Salvador' }
]);

assert.strictEqual(songs.length, 2);
assert.deepStrictEqual(music.shapeOf('Bm7').frets, [-1, 2, 4, 2, 3, 2]);
assert.deepStrictEqual(music.shapeOf('A/C#').frets, [-1, 4, 2, 2, 2, 0]);
assert.deepStrictEqual(music.shapeOf('Gm/Bb').frets, [-1, 1, 0, 3, 3, 3]);
assert.ok(music.spoken('Gm/Bb').indexOf('baixo em Bb') !== -1, music.spoken('Gm/Bb'));
assert.ok(music.spoken('A/C#').indexOf('baixo em C#') !== -1, music.spoken('A/C#'));

var pot = songs[1];
assert.strictEqual(pot.key, 'D');
function joined(song) {
  return song.lines.map(function (line) {
    if (!line.parts) return '';
    return line.parts.map(function (part) { return part.text; }).filter(Boolean).join(' ');
  }).filter(Boolean);
}
var potLines = joined(pot);
assert.strictEqual(potLines.filter(function (text) { return text.indexOf('Junto ao poço estava eu') !== -1; }).length, 2);
assert.strictEqual(potLines.filter(function (text) { return text === 'Fonte de águas vivas'; }).length, 2);
assert.strictEqual(potLines.filter(function (text) { return text.indexOf("minh'alma esperou") !== -1; }).length, 8);
assert.ok(potLines.some(function (text) { return text.indexOf('ofereceu') !== -1; }));
var last = pot.lines[pot.lines.length - 1];
assert.deepStrictEqual(last.parts[last.parts.length - 1].chords, ['D']);
assert.strictEqual(last.parts[last.parts.length - 1].text, 'Salvador');

var aclame = songs[0];
var seen = {};
music.eachChord(aclame.lines, function (token) { seen[token] = 1; });
assert.deepStrictEqual(Object.keys(seen).sort(), ['C', 'D', 'Em', 'G']);

var phrases = aclame.lines.filter(function (line) { return line.parts && line.parts.some(function (part) { return part.text; }); });
assert.strictEqual(phrases.filter(function (line) {
  return line.parts.map(function (part) { return part.text; }).join(' ').indexOf('Meu Jesus') !== -1;
}).length, 2);
assert.strictEqual(phrases[0].parts[1].chords[0], 'D');
assert.strictEqual(phrases[0].parts[1].text, 'Salvador');
assert.ok(phrases.some(function (line) {
  return line.parts.some(function (part) { return part.text === 'adorarei' && part.chords.join() === 'C,D'; });
}));

songs.forEach(function (song) {
  var keyPc = music.parseChord(song.key).rootPc;
  for (var semi = 0; semi < 12; semi++) {
    var flats = music.preferFlats(keyPc + semi);
    music.eachChord(song.lines, function (token) {
      var next = music.transposeChord(token, semi, flats);
      var shape = music.shapeOf(next);
      assert.ok(shape && shape.frets && shape.frets.length === 6, song.id + ' ' + next + ' sem forma');
    });
  }
});

function barreY(name) {
  return Number(/class="barre"[^>]*y="([^"]+)"/.exec(music.diagramSvg(name).svg)[1]);
}
assert.ok(barreY('F') > 20 && barreY('F') < 40, 'pestana do Fá');
assert.ok(barreY('B') > 20 && barreY('B') < 40, 'pestana do Si ' + barreY('B'));

var svg = music.diagramSvg('Em');
assert.ok(svg.svg.indexOf('<svg') === 0);
assert.ok(svg.spoken.indexOf('Mi menor') === 0);

assert.deepStrictEqual(music.pitchesOf('Em', 0), [40, 47, 52, 55, 59, 64]);
assert.deepStrictEqual(music.pitchesOf('D', 0), [50, 57, 62, 66]);
assert.strictEqual(music.pitchesOf('E', 2)[0], 42);
assert.ok(music.pitchesOf('Bm7', 0).length >= 4);
assert.strictEqual(guitar.barSeconds(120), 2);
assert.deepStrictEqual(guitar.hitTimes(60, 1).map(function (hit) { return hit.at; }), [0, 1, 1.5, 2, 2.5, 3]);
assert.deepStrictEqual(guitar.hitTimes(60, 1).map(function (hit) { return hit.dir; }), [1, 1, -1, -1, 1, -1]);
assert.deepStrictEqual(guitar.clipHits(60, 0, 2).map(function (hit) { return hit.at; }), [0, 1]);
assert.deepStrictEqual(guitar.clipHits(60, 0, 6).map(function (hit) { return hit.at; }), [0, 1, 2, 3, 4, 5]);
assert.deepStrictEqual(guitar.clipHits(60, 1, 2).map(function (hit) { return hit.at; }), [0, 1, 1.5]);
assert.deepStrictEqual(guitar.clipHits(60, 1, 1).map(function (hit) { return hit.at; }), [0]);
assert.strictEqual(guitar.noteFile(40), 'E2.mp3');
assert.strictEqual(guitar.noteFile(45), 'A2.mp3');
assert.strictEqual(guitar.noteFile(49), 'Db3.mp3');
assert.strictEqual(guitar.noteFile(64), 'E4.mp3');
var sampleFs = require('fs');
['G', 'D', 'Em', 'C', 'Bm7', 'A/C#', 'Gm/Bb'].forEach(function (name) {
  music.pitchesOf(name, 0).concat(music.pitchesOf(name, 7)).forEach(function (midi) {
    assert.ok(sampleFs.existsSync('samples/' + guitar.noteFile(midi)), name + ' ' + guitar.noteFile(midi));
  });
});

function pitchSet(token) {
  var seen = {};
  music.pitchesOf(token, 0).forEach(function (midi) { seen[midi % 12] = 1; });
  return seen;
}
function lowestPc(token) {
  var notes = music.pitchesOf(token, 0);
  var low = notes[0];
  notes.forEach(function (midi) { if (midi < low) low = midi; });
  return low % 12;
}
function expectChord(token, root, third, extra) {
  var got = pitchSet(token);
  assert.ok(got[root], token + ' sem fundamental');
  assert.ok(got[third], token + ' sem terça');
  assert.ok(got[(root + 7) % 12], token + ' sem quinta');
  (extra || []).forEach(function (pc) { assert.ok(got[pc], token + ' sem ' + pc); });
  assert.ok(music.shapeOf(token).frets, token + ' sem forma');
}
['C', 'D', 'E', 'F', 'G', 'A', 'B', 'G/B', 'D/F#'].forEach(function (name) {
  var parsed = music.parseChord(name);
  expectChord(name, parsed.rootPc, (parsed.rootPc + 4) % 12);
  if (parsed.bassPc !== null) assert.strictEqual(lowestPc(name), parsed.bassPc, name + ' baixo');
});
['Am', 'Em', 'Dm', 'Bm', 'F#m', 'Em7'].forEach(function (name) {
  var parsed = music.parseChord(name);
  expectChord(name, parsed.rootPc, (parsed.rootPc + 3) % 12, name.indexOf('7') === -1 ? [] : [(parsed.rootPc + 10) % 12]);
});
['A7', 'D7', 'E7', 'G7', 'C7', 'B7', 'Asus4'].forEach(function (name) {
  assert.ok(music.pitchesOf(name, 0).length >= 4, name);
  assert.ok(music.shapeOf(name).frets, name);
});

songs.forEach(function (song) {
  var names = {};
  music.eachChord(song.lines, function (token) { names[token] = 1; });
  Object.keys(names).forEach(function (token) {
    var original = music.parseChord(token);
    var minor = original.suffix.charAt(0) === 'm';
    for (var semi = 0; semi < 12; semi++) {
      var flats = music.preferFlats(music.parseChord(song.key).rootPc + semi);
      var next = music.transposeChord(token, semi, flats);
      var parsed = music.parseChord(next);
      var third = (parsed.rootPc + (minor ? 3 : 4)) % 12;
      var extra = original.suffix.indexOf('7') === -1 ? [] : [(parsed.rootPc + 10) % 12];
      expectChord(next, parsed.rootPc, third, extra);
      if (parsed.bassPc !== null) assert.strictEqual(lowestPc(next), parsed.bassPc, next + ' baixo');
    }
  });
});

console.log('ok');
