(function (root) {
  // shortcut: dim, aug e nona ficam sem forma; o baixo entra na corda mais grave que couber.
  var SHARPS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  var FLATS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  var FLAT_KEYS = { 1: 1, 3: 1, 5: 1, 8: 1, 10: 1 };
  var NAMES = { C: 'Dó', D: 'Ré', E: 'Mi', F: 'Fá', G: 'Sol', A: 'Lá', B: 'Si' };
  var QUALITY_PT = {
    maj: 'maior',
    min: 'menor',
    '7': 'com sétima',
    m7: 'menor com sétima',
    M7: 'maior com sétima',
    sus4: 'sus4',
    sus2: 'sus2'
  };
  var SUFFIX_PARTS = ['maj7', 'maj', 'min', 'sus4', 'sus2', 'sus', 'add9', 'add', 'aug', 'dim', 'm7', 'm9', '7M', 'M7', 'm', 'b5', '#5', 'b9', '#9', '13', '11', '9', '7', '6', '5', '4', '2', '°', '+', 'M'];
  var OPEN = {
    C: [-1, 3, 2, 0, 1, 0],
    D: [-1, -1, 0, 2, 3, 2],
    E: [0, 2, 2, 1, 0, 0],
    G: [3, 2, 0, 0, 0, 3],
    A: [-1, 0, 2, 2, 2, 0],
    Am: [-1, 0, 2, 2, 1, 0],
    Dm: [-1, -1, 0, 2, 3, 1],
    Em: [0, 2, 2, 0, 0, 0],
    A7: [-1, 0, 2, 0, 2, 0],
    D7: [-1, -1, 0, 2, 1, 2],
    E7: [0, 2, 0, 1, 0, 0],
    G7: [3, 2, 0, 0, 0, 1],
    C7: [-1, 3, 2, 3, 1, 0],
    B7: [-1, 2, 1, 2, 0, 2],
    Em7: [0, 2, 0, 0, 0, 0],
    Am7: [-1, 0, 2, 0, 1, 0],
    Dm7: [-1, -1, 0, 2, 1, 1],
    Asus4: [-1, 0, 2, 2, 3, 0],
    Dsus4: [-1, -1, 0, 2, 3, 3],
    Esus4: [0, 2, 2, 2, 0, 0],
    Asus2: [-1, 0, 2, 2, 0, 0],
    Dsus2: [-1, -1, 0, 2, 3, 0],
    Bm7: [-1, 2, 4, 2, 3, 2],
    'A/C#': [-1, 4, 2, 2, 2, 0],
    'Gm/Bb': [-1, 1, 0, 3, 3, 3]
  };
  var E_SHAPE = {
    maj: [0, 2, 2, 1, 0, 0],
    min: [0, 2, 2, 0, 0, 0],
    '7': [0, 2, 0, 1, 0, 0],
    m7: [0, 2, 0, 0, 0, 0],
    M7: [0, 2, 1, 1, 0, 0],
    sus4: [0, 2, 2, 2, 0, 0],
    sus2: [0, 2, 2, 4, 0, 0]
  };
  var A_SHAPE = {
    maj: [-1, 0, 2, 2, 2, 0],
    min: [-1, 0, 2, 2, 1, 0],
    '7': [-1, 0, 2, 0, 2, 0],
    m7: [-1, 0, 2, 0, 1, 0],
    M7: [-1, 0, 2, 1, 2, 0],
    sus4: [-1, 0, 2, 2, 3, 0],
    sus2: [-1, 0, 2, 2, 0, 0]
  };
  var STRING_MIDI = [40, 45, 50, 55, 59, 64];

  function mod12(n) {
    return ((n % 12) + 12) % 12;
  }

  function preferFlats(keyPc) {
    return !!FLAT_KEYS[mod12(keyPc)];
  }

  function spell(pc, flats) {
    return (flats ? FLATS : SHARPS)[mod12(pc)];
  }

  function suffixOk(suffix) {
    var rest = suffix || '';
    var guard = 0;
    while (rest && guard < 6) {
      var hit = '';
      for (var i = 0; i < SUFFIX_PARTS.length; i++) {
        if (rest.indexOf(SUFFIX_PARTS[i]) === 0 && SUFFIX_PARTS[i].length > hit.length) hit = SUFFIX_PARTS[i];
      }
      if (!hit) return false;
      rest = rest.slice(hit.length);
      guard++;
    }
    return rest.length === 0;
  }

  function parseChord(token) {
    var match = /^([A-G])([#b]?)([^/]*)(?:\/([A-G])([#b]?))?$/.exec(token);
    if (!match || !suffixOk(match[3])) return null;
    var rootPc = SHARPS.indexOf(match[1]);
    if (match[2] === '#') rootPc = mod12(rootPc + 1);
    if (match[2] === 'b') rootPc = mod12(rootPc - 1);
    var bassPc = null;
    if (match[4]) {
      bassPc = SHARPS.indexOf(match[4]);
      if (match[5] === '#') bassPc = mod12(bassPc + 1);
      if (match[5] === 'b') bassPc = mod12(bassPc - 1);
    }
    return { rootPc: rootPc, suffix: match[3] || '', bassPc: bassPc };
  }

  function formatChord(parsed, flats) {
    var name = spell(parsed.rootPc, flats) + parsed.suffix;
    if (parsed.bassPc !== null && parsed.bassPc !== undefined) name += '/' + spell(parsed.bassPc, flats);
    return name;
  }

  function transposeChord(token, semitones, flats) {
    var parsed = parseChord(token);
    if (!parsed) return token;
    return formatChord({
      rootPc: mod12(parsed.rootPc + semitones),
      suffix: parsed.suffix,
      bassPc: parsed.bassPc === null || parsed.bassPc === undefined ? null : mod12(parsed.bassPc + semitones)
    }, flats);
  }

  function qualityOf(suffix) {
    if (!suffix || suffix === 'M') return 'maj';
    if (suffix === 'm' || suffix === 'min') return 'min';
    if (suffix === '7') return '7';
    if (suffix === 'm7' || suffix === 'min7') return 'm7';
    if (suffix === 'maj7' || suffix === 'M7' || suffix === '7M') return 'M7';
    if (suffix === 'sus' || suffix === 'sus4' || suffix === '4') return 'sus4';
    if (suffix === 'sus2' || suffix === '2') return 'sus2';
    return null;
  }

  function shiftShape(shape, fret) {
    return shape.map(function (n) { return n < 0 ? -1 : n + fret; });
  }

  function barreShape(rootPc, quality) {
    var eFret = mod12(rootPc - 4);
    var aFret = mod12(rootPc - 9);
    var useA = quality === 'sus2' ? aFret <= eFret : aFret < eFret;
    if (eFret === 0 && quality !== 'sus2') useA = false;
    if (aFret === 0) useA = true;
    var table = useA ? A_SHAPE : E_SHAPE;
    return shiftShape(table[quality], useA ? aFret : eFret);
  }

  function lookupNames(parsed, flats) {
    var names = [formatChord(parsed, flats), formatChord(parsed, !flats)];
    if (parsed.bassPc !== null && parsed.bassPc !== undefined) {
      var bare = { rootPc: parsed.rootPc, suffix: parsed.suffix, bassPc: null };
      names.push(formatChord(bare, flats), formatChord(bare, !flats));
    }
    return names;
  }

  function upperFrets(parsed) {
    var bare = { rootPc: parsed.rootPc, suffix: parsed.suffix, bassPc: null };
    var names = lookupNames(bare, false).concat(lookupNames(bare, true));
    for (var i = 0; i < names.length; i++) {
      if (OPEN[names[i]]) return OPEN[names[i]].slice();
    }
    var quality = qualityOf(parsed.suffix);
    return quality ? barreShape(parsed.rootPc, quality) : null;
  }

  function withBass(frets, bassPc, maxFret) {
    for (var i = 0; i < 6; i++) {
      var fret = mod12(bassPc - (STRING_MIDI[i] % 12));
      if (fret > maxFret) continue;
      var next = frets.slice();
      next[i] = fret;
      for (var k = 0; k < i; k++) next[k] = -1;
      return next;
    }
    return null;
  }

  function shapeScore(frets) {
    var max = 0;
    var muted = 0;
    var notes = 0;
    frets.forEach(function (fret) {
      if (fret < 0) muted += 1;
      else {
        notes += 1;
        if (fret > max) max = fret;
      }
    });
    if (notes < 4) return 1000 + max;
    return max * 10 + muted * 3;
  }

  function slashFrets(parsed) {
    var quality = qualityOf(parsed.suffix);
    var interval = mod12(parsed.bassPc - parsed.rootPc);
    var options = [];
    if (quality === 'maj' && interval === 4) {
      var fret = mod12(parsed.rootPc - 9);
      options.push([-1, fret + 4, fret + 2, fret + 2, fret + 2, fret]);
    }
    if ((quality === 'min' || quality === 'm7') && interval === 3) {
      var shift = mod12(parsed.rootPc - 7);
      options.push([-1, 1 + shift, shift, 3 + shift, 3 + shift, 3 + shift]);
      var minorFret = mod12(parsed.rootPc - 9);
      options.push([-1, minorFret + 3, minorFret + 2, minorFret + 2, minorFret + 1, minorFret]);
    }
    var upper = upperFrets(parsed);
    if (upper) {
      var easy = withBass(upper, parsed.bassPc, 4);
      var reach = withBass(upper, parsed.bassPc, 7);
      if (easy) options.push(easy);
      if (reach) options.push(reach);
    }
    var best = null;
    var bestScore = 1e9;
    options.forEach(function (option) {
      var score = shapeScore(option);
      if (score < bestScore) {
        bestScore = score;
        best = option;
      }
    });
    return best;
  }

  function shapeOf(token) {
    var parsed = parseChord(token);
    if (!parsed) return null;
    var names = lookupNames(parsed, false).concat(lookupNames(parsed, true));
    for (var i = 0; i < names.length; i++) {
      if (names[i].indexOf('/') !== -1 && OPEN[names[i]]) {
        return { frets: OPEN[names[i]].slice(), slash: false, parsed: parsed };
      }
    }
    if (parsed.bassPc !== null && parsed.bassPc !== undefined) {
      var voiced = slashFrets(parsed);
      if (voiced) return { frets: voiced, slash: false, parsed: parsed };
      var bare = upperFrets(parsed);
      if (bare) return { frets: bare, slash: true, parsed: parsed };
    }
    for (var j = 0; j < names.length; j++) {
      if (OPEN[names[j]]) return { frets: OPEN[names[j]].slice(), slash: false, parsed: parsed };
    }
    var quality = qualityOf(parsed.suffix);
    if (!quality) return { frets: null, slash: false, parsed: parsed };
    return { frets: barreShape(parsed.rootPc, quality), slash: false, parsed: parsed };
  }

  function spoken(token) {
    var parsed = parseChord(token);
    if (!parsed) return token;
    var letter = SHARPS[parsed.rootPc].charAt(0);
    var acc = SHARPS[parsed.rootPc].length > 1 ? ' sustenido' : (FLATS[parsed.rootPc].length > 1 && FLATS[parsed.rootPc] !== SHARPS[parsed.rootPc] ? '' : '');
    var sharpName = SHARPS[parsed.rootPc];
    var flatName = FLATS[parsed.rootPc];
    var useFlat = sharpName !== flatName && sharpName.indexOf('#') !== -1 && token.indexOf('b') !== -1;
    var pcName = useFlat ? flatName : sharpName;
    var base = NAMES[pcName.charAt(0)];
    if (pcName.length > 1) base += pcName.charAt(1) === '#' ? ' sustenido' : ' bemol';
    var quality = qualityOf(parsed.suffix);
    var phrase = base + (quality && QUALITY_PT[quality] ? ' ' + QUALITY_PT[quality] : '');
    if (parsed.bassPc !== null && parsed.bassPc !== undefined) {
      var bassToken = token.slice(token.indexOf('/') + 1);
      phrase += ', baixo em ' + spell(parsed.bassPc, useFlat || bassToken.indexOf('b') !== -1);
    }
    return phrase;
  }

  function escapeAttr(value) {
    return String(value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function diagramSvg(token) {
    var found = shapeOf(token);
    var label = spoken(token);
    if (!found || !found.frets) {
      return { svg: '', spoken: label, note: 'Sem diagrama para esse acorde.' };
    }
    var frets = found.frets;
    var pressed = frets.filter(function (f) { return f > 0; });
    var max = pressed.length ? Math.max.apply(null, pressed) : 0;
    var min = pressed.length ? Math.min.apply(null, pressed) : 0;
    var hasOpen = frets.some(function (f) { return f === 0; });
    var start = 0;
    var count = Math.max(4, max);
    if (!(min <= 1 || (hasOpen && max <= 5))) {
      start = min;
      count = Math.max(4, max - min + 1);
    }
    var left = 22;
    var top = 22;
    var gapX = 14;
    var gapY = 18;
    var width = left + gapX * 5 + 16;
    var height = top + gapY * count + 12;
    var barreAt = null;
    if (!hasOpen && min > 0) {
      var onMin = frets.filter(function (f) { return f === min; }).length;
      if (onMin >= 2) barreAt = min;
    }
    var parts = ['<svg class="diagram" viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="Diagrama de ' + escapeAttr(label) + '">'];
    for (var s = 0; s < 6; s++) {
      var x = left + s * gapX;
      parts.push('<line x1="' + x + '" y1="' + top + '" x2="' + x + '" y2="' + (top + gapY * count) + '" />');
    }
    for (var r = 0; r <= count; r++) {
      var y = top + r * gapY;
      var nut = r === 0 && start === 0 ? ' nut' : '';
      parts.push('<line class="fret' + nut + '" x1="' + left + '" y1="' + y + '" x2="' + (left + gapX * 5) + '" y2="' + y + '" />');
    }
    if (start > 0) {
      parts.push('<text class="fret-no" x="8" y="' + (top + 13) + '">' + start + '</text>');
    }
    function fretCenter(fret) {
      return start === 0 ? fret - 0.5 : fret - start + 0.5;
    }
    if (barreAt !== null) {
      var from = -1;
      var to = -1;
      frets.forEach(function (f, i) {
        if (f < 0) return;
        if (from === -1) from = i;
        to = i;
      });
      if (from !== -1) {
        var by = top + fretCenter(barreAt) * gapY;
        parts.push('<rect class="barre" x="' + (left + from * gapX - 5) + '" y="' + (by - 4) + '" width="' + ((to - from) * gapX + 10) + '" height="8" rx="4" />');
      }
    }
    frets.forEach(function (fret, index) {
      var x = left + index * gapX;
      if (fret < 0) {
        parts.push('<text class="mute" x="' + x + '" y="14">×</text>');
        return;
      }
      if (fret === 0) {
        parts.push('<circle class="open" cx="' + x + '" cy="11" r="4" />');
        return;
      }
      if (fret === barreAt) return;
      var cy = top + fretCenter(fret) * gapY;
      parts.push('<circle class="dot" cx="' + x + '" cy="' + cy + '" r="5" />');
    });
    parts.push('</svg>');
    var note = '';
    if (found.slash) note = 'A forma é do acorde. O baixo muda.';
    return { svg: parts.join(''), spoken: label, note: note };
  }

  function isChordToken(token) {
    return !!parseChord(token);
  }

  function parseCifra(text) {
    var rows = String(text).replace(/\r/g, '').split('\n');
    var lines = [];
    var pending = null;
    function flushPending() {
      if (!pending) return;
      lines.push({
        parts: pending.map(function (chord) { return { chord: chord.token, text: '' }; })
      });
      pending = null;
    }
    rows.forEach(function (row) {
      var section = /^\s*\[([^\]]+)\]\s*(.*)$/.exec(row);
      var body = row;
      if (section) {
        flushPending();
        lines.push({ section: section[1].trim() });
        body = section[2];
        if (!body.trim()) return;
      }
      if (!body.trim()) {
        flushPending();
        return;
      }
      var tokens = body.trim().split(/\s+/);
      if (tokens.every(isChordToken)) {
        flushPending();
        var starts = [];
        var search = 0;
        tokens.forEach(function (token) {
          var at = body.indexOf(token, search);
          starts.push({ token: token, at: at });
          search = at + token.length;
        });
        pending = starts;
        return;
      }
      if (pending) {
        lines.push({ parts: pairChordLine(pending, body) });
        pending = null;
        return;
      }
      lines.push({ text: body.trim() });
    });
    flushPending();
    return lines;
  }

  function snapColumn(lyric, at) {
    if (at <= 0) return 0;
    if (at >= lyric.length) return lyric.length;
    var before = lyric.charAt(at - 1);
    var here = lyric.charAt(at);
    if (/\s/.test(before) || /\s/.test(here)) return at;
    var wordStart = at;
    while (wordStart > 0 && !/\s/.test(lyric.charAt(wordStart - 1))) wordStart--;
    if (at - wordStart <= 2) return wordStart;
    return at;
  }

  function pairChordLine(chords, lyric) {
    var cuts = chords.map(function (chord) { return snapColumn(lyric, chord.at); });
    for (var i = 1; i < cuts.length; i++) if (cuts[i] < cuts[i - 1]) cuts[i] = cuts[i - 1];
    var parts = [];
    if (cuts[0] > 0) {
      var lead = lyric.slice(0, cuts[0]).trim();
      if (lead) parts.push({ chord: '', text: lead });
    }
    chords.forEach(function (chord, index) {
      var end = index + 1 < cuts.length ? cuts[index + 1] : lyric.length;
      parts.push({ chord: chord.token, text: lyric.slice(cuts[index], end).trim() });
    });
    return parts;
  }

  function chordIntervals(suffix) {
    if (suffix && suffix.indexOf('dim') !== -1) return [0, 3, 6, 12];
    var quality = qualityOf(suffix);
    if (quality === 'min') return [0, 3, 7, 12];
    if (quality === '7') return [0, 4, 7, 10];
    if (quality === 'm7') return [0, 3, 7, 10];
    if (quality === 'M7') return [0, 4, 7, 11];
    if (quality === 'sus4') return [0, 5, 7, 12];
    if (quality === 'sus2') return [0, 2, 7, 12];
    return [0, 4, 7, 12];
  }

  function pitchesOf(token, capo) {
    capo = capo || 0;
    var shape = shapeOf(token);
    if (shape && shape.frets) {
      var notes = [];
      for (var i = 0; i < STRING_MIDI.length; i++) {
        if (shape.frets[i] < 0) continue;
        notes.push(STRING_MIDI[i] + shape.frets[i] + capo);
      }
      return notes;
    }
    var parsed = parseChord(token);
    if (!parsed) return [];
    var root = 48 + parsed.rootPc;
    if (root < 50) root += 12;
    var notes = chordIntervals(parsed.suffix).map(function (step) { return root + step + capo; });
    if (parsed.bassPc !== null && parsed.bassPc !== undefined) notes.unshift(40 + parsed.bassPc + capo);
    return notes;
  }

  function eachChord(lines, visit) {
    lines.forEach(function (line, lineIndex) {
      var n = 0;
      var parts = line.parts || [{ chords: line.chords || [] }];
      parts.forEach(function (part) {
        var tokens = part.chords || (part.chord ? [part.chord] : []);
        tokens.forEach(function (token) {
          if (!token) return;
          visit(token, lineIndex + ':' + n, lineIndex, n);
          n += 1;
        });
      });
    });
  }

  root.CifrasMusic = {
    parseChord: parseChord,
    transposeChord: transposeChord,
    preferFlats: preferFlats,
    spell: spell,
    mod12: mod12,
    shapeOf: shapeOf,
    pitchesOf: pitchesOf,
    diagramSvg: diagramSvg,
    spoken: spoken,
    parseCifra: parseCifra,
    eachChord: eachChord,
    SHARPS: SHARPS
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = root.CifrasMusic;
})(typeof globalThis !== 'undefined' ? globalThis : this);
