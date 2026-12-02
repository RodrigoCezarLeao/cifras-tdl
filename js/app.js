(function () {
  var music = globalThis.CifrasMusic;
  var guitar = globalThis.CifrasGuitar;
  var songs = globalThis.CifrasSongs;
  var app = document.getElementById('app');
  var MARKS = [
    { id: 'red', label: 'Vermelho' },
    { id: 'green', label: 'Verde' },
    { id: 'blue', label: 'Azul' },
    { id: 'amber', label: 'Âmbar' }
  ];
  var OPEN_CHORDS = ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'Am', 'Em', 'Dm', 'A7', 'D7', 'E7', 'G7', 'C7', 'B7', 'Bm', 'F#m', 'Em7', 'G/B', 'D/F#', 'Asus4'];
  var memory = { selected: null };
  var wideQuery = window.matchMedia('(min-width: 880px)');
  var roll = { on: false, speed: 3, last: 0, carry: 0, raf: 0 };
  var play = { on: false, index: 0, nextTime: 0, timer: 0, waits: [] };
  var guitarPref = { bpm: 72, levada: 1 };

  function el(tag, attrs, kids) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (key) {
      var value = attrs[key];
      if (value === null || value === undefined || value === false) return;
      if (key === 'class') node.className = value;
      else if (key.slice(0, 2) === 'on') node.addEventListener(key.slice(2).toLowerCase(), value);
      else node.setAttribute(key, value);
    });
    (kids || []).forEach(function (kid) {
      if (kid === null || kid === undefined || kid === false) return;
      node.appendChild(typeof kid === 'string' ? document.createTextNode(kid) : kid);
    });
    return node;
  }

  function keepChord(token) {
    return typeof token === 'string' && !!music.parseChord(token);
  }

  function readSwaps(raw) {
    var out = {};
    if (!raw || typeof raw !== 'object') return out;
    Object.keys(raw).forEach(function (key) {
      if (/^\d+:\d+$/.test(key) && keepChord(raw[key])) out[key] = raw[key];
    });
    return out;
  }

  function readExtras(raw) {
    var out = {};
    if (!raw || typeof raw !== 'object') return out;
    Object.keys(raw).forEach(function (key) {
      if (!/^\d+:\d+$/.test(key) || !Array.isArray(raw[key])) return;
      var list = raw[key].filter(keepChord);
      if (list.length) out[key] = list;
    });
    return out;
  }

  function readBeats(raw) {
    var out = {};
    if (!raw || typeof raw !== 'object') return out;
    Object.keys(raw).forEach(function (key) {
      var n = Number(raw[key]);
      if (/^\d+:\d+(\+\d+)?$/.test(key) && n >= 1 && n <= 16 && n !== 4) out[key] = n;
    });
    return out;
  }

  function beatsOf(data, id) {
    var n = data.beats[id];
    return n >= 1 && n <= 16 ? n : 4;
  }

  function readStore(song) {
    var data = { semi: 0, capo: song.capo || 0, marks: {}, swaps: {}, extras: {}, beats: {} };
    try {
      var saved = JSON.parse(localStorage.getItem('cifras:' + song.id) || 'null');
      if (!saved) return data;
      if (typeof saved.semi === 'number') data.semi = music.mod12(saved.semi);
      if (typeof saved.capo === 'number') data.capo = Math.max(0, Math.min(7, saved.capo));
      if (saved.marks) data.marks = saved.marks;
      data.swaps = readSwaps(saved.swaps);
      data.extras = readExtras(saved.extras);
      data.beats = readBeats(saved.beats);
    } catch (error) { /* keep defaults */ }
    return data;
  }

  function writeStore(song, data) {
    try { localStorage.setItem('cifras:' + song.id, JSON.stringify(data)); } catch (error) { /* private mode */ }
  }

  function keyPc(song, semi) {
    return music.mod12(music.parseChord(song.key).rootPc + semi);
  }

  function keyLabel(song, semi) {
    var pc = keyPc(song, semi);
    return music.spell(pc, music.preferFlats(pc));
  }

  function showChord(song, data, token) {
    if (!data.semi) return token;
    return music.transposeChord(token, data.semi, music.preferFlats(keyPc(song, data.semi)));
  }

  function isChart() {
    return /\/cifra(?:\/(?:index\.html)?)?$/.test(location.pathname);
  }

  function rootPath() {
    var path = location.pathname;
    var mark = path.search(/\/cifra(?:\/(?:index\.html)?)?$/);
    var dir = mark >= 0 ? path.slice(0, mark) : path.replace(/\/index\.html$/, '').replace(/\/$/, '');
    return dir + '/';
  }

  function lyricHref(hash) {
    return rootPath() + (hash || '');
  }

  function chartHref(hash) {
    return rootPath() + 'cifra/' + (hash || '');
  }

  function route() {
    var hash = location.hash || '';
    if (hash === '#/inicio') return { name: 'home' };
    var match = /^#\/c\/([\w-]+)$/.exec(hash);
    if (match) return { name: 'song', id: match[1] };
    if (hash === '#/esquema') return { name: 'song', id: songs[0].id };
    return { name: 'song', id: songs[0].id };
  }

  function songById(id) {
    return songs.filter(function (song) { return song.id === id; })[0] || null;
  }

  function chartToken(song, id) {
    var base = String(id || '').split('+')[0];
    var found = null;
    music.eachChord(song.lines, function (token, occ) {
      if (occ === base) found = token;
    });
    return found;
  }

  function visitShown(song, data, visit) {
    music.eachChord(song.lines, function (token, id) {
      visit(data.swaps[id] || token, id);
      (data.extras[id] || []).forEach(function (extra, index) {
        visit(extra, id + '+' + index);
      });
    });
  }

  function findToken(song, id) {
    if (!id) return null;
    var chart = chartToken(song, id);
    if (!chart) return null;
    var data = readStore(song);
    var parts = String(id).split('+');
    if (parts.length === 2) {
      var list = data.extras[parts[0]] || [];
      return list[Number(parts[1])] || null;
    }
    return data.swaps[id] || chart;
  }

  function cleanChord(raw) {
    var text = String(raw || '').trim().replace(/\s+/g, '');
    if (!text) return '';
    text = text.charAt(0).toUpperCase() + text.slice(1);
    text = text.replace(/\/([a-gA-G])/g, function (_, note) { return '/' + note.toUpperCase(); });
    return music.parseChord(text) ? text : '';
  }

  function toWritten(song, data, typed) {
    var cleaned = cleanChord(typed);
    if (!cleaned || !data.semi) return cleaned;
    return music.transposeChord(cleaned, -data.semi, music.preferFlats(music.parseChord(song.key).rootPc));
  }

  function uniqueNames(song, data) {
    var names = [];
    var seen = {};
    visitShown(song, data, function (token) {
      var name = showChord(song, data, token);
      if (!seen[name]) {
        seen[name] = 1;
        names.push(name);
      }
    });
    return names;
  }

  function diagramCard(name, on, capo) {
    var art = music.diagramSvg(name);
    var figure = el('button', {
      class: 'card' + (on ? ' is-on' : ''),
      type: 'button',
      'aria-label': 'Ouvir ' + name,
      onClick: function () { hear(name, capo || 0); }
    }, [
      el('strong', null, [name]),
      el('span', null, [art.spoken || ''])
    ]);
    if (art.svg) {
      var holder = el('div');
      holder.innerHTML = art.svg;
      figure.insertBefore(holder.firstChild, figure.children[1]);
    } else {
      figure.appendChild(el('span', null, [art.note || '']));
    }
    return figure;
  }

  function stepper(label, value, onMinus, onPlus, minusOff) {
    return el('div', { class: 'control' }, [
      el('span', { class: 'control-label' }, [label]),
      el('button', { class: 'step', type: 'button', 'aria-label': 'Diminuir ' + label, disabled: minusOff ? 'disabled' : null, onClick: onMinus }, ['−']),
      el('span', { class: 'readout' + (label === 'Capo' ? ' small' : ''), 'aria-live': 'polite' }, [String(value)]),
      el('button', { class: 'step', type: 'button', 'aria-label': 'Aumentar ' + label, onClick: onPlus }, ['+'])
    ]);
  }

  function readRoll() {
    try {
      var saved = Number(localStorage.getItem('cifras:rolagem'));
      if (saved >= 1 && saved <= 8) roll.speed = saved;
    } catch (error) { /* keep default */ }
  }

  function writeRoll() {
    try { localStorage.setItem('cifras:rolagem', String(roll.speed)); } catch (error) { /* private mode */ }
  }

  function rollPx(speed) {
    return 12 + (speed - 1) * 14;
  }

  function stopRoll() {
    roll.on = false;
    roll.last = 0;
    roll.carry = 0;
    if (roll.raf) cancelAnimationFrame(roll.raf);
    roll.raf = 0;
  }

  function rollTick(now) {
    if (!roll.on) return;
    if (!roll.last) {
      roll.last = now;
      roll.raf = requestAnimationFrame(rollTick);
      return;
    }
    var dt = Math.min(80, now - roll.last);
    roll.last = now;
    roll.carry += rollPx(roll.speed) * dt / 1000;
    var step = roll.carry | 0;
    if (step > 0) {
      roll.carry -= step;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      if (window.scrollY >= max - 1) {
        stopRoll();
        draw(false);
        return;
      }
      window.scrollBy(0, step);
    }
    roll.raf = requestAnimationFrame(rollTick);
  }

  function startRoll() {
    if (roll.on) return;
    stopPlay();
    roll.on = true;
    roll.last = 0;
    roll.carry = 0;
    roll.raf = requestAnimationFrame(rollTick);
  }

  function readGuitar() {
    try {
      var saved = JSON.parse(localStorage.getItem('cifras:violao') || 'null');
      if (!saved) return;
      if (saved.bpm >= 48 && saved.bpm <= 168) guitarPref.bpm = saved.bpm;
      if (saved.levada >= 0 && saved.levada < guitar.LEVADAS.length) guitarPref.levada = saved.levada;
    } catch (error) { /* keep default */ }
  }

  function writeGuitar() {
    try { localStorage.setItem('cifras:violao', JSON.stringify(guitarPref)); } catch (error) { /* private mode */ }
  }

  function currentSong() {
    var view = route();
    return view.name === 'song' ? songById(view.id) : null;
  }

  function shownList(song, data) {
    var list = [];
    visitShown(song, data, function (written, id) { list.push({ written: written, id: id }); });
    return list;
  }

  function stopPlay() {
    play.on = false;
    memory.playingId = null;
    if (play.timer) clearTimeout(play.timer);
    play.timer = 0;
    (play.waits || []).forEach(clearTimeout);
    play.waits = [];
  }

  function findChord(id) {
    var chords = document.querySelectorAll('.chord');
    for (var i = 0; i < chords.length; i++) {
      if (chords[i].getAttribute('data-occ') === id) return chords[i];
    }
    return null;
  }

  function visibleBand() {
    var bar = document.querySelector('.toolbar');
    var top = bar ? bar.getBoundingClientRect().bottom + 12 : 12;
    var playbar = document.querySelector('.playbar');
    var bottom = playbar ? playbar.getBoundingClientRect().top - 12 : window.innerHeight - 24;
    var sheet = document.querySelector('.inspector.open');
    if (sheet && !wideQuery.matches) bottom = Math.min(bottom, sheet.getBoundingClientRect().top - 12);
    return { top: top, bottom: bottom };
  }

  function placeInBand(node) {
    if (!node) return;
    var band = visibleBand();
    var rect = node.getBoundingClientRect();
    if (rect.top >= band.top && rect.bottom <= band.bottom) return;
    var room = Math.max(0, band.bottom - band.top);
    var target = band.top + Math.max(0, (room - Math.min(rect.height, room)) / 2);
    window.scrollBy(0, rect.top - target);
  }

  function paintPlay(id) {
    if (!play.on) return;
    memory.playingId = id;
    var previous = document.querySelectorAll('.chord.is-play');
    for (var i = 0; i < previous.length; i++) previous[i].classList.remove('is-play');
    var node = findChord(id);
    if (!node) return;
    node.classList.add('is-play');
    placeInBand(node);
  }

  function queueHighlight(id, when) {
    var ms = Math.max(0, (when - guitar.now()) * 1000);
    play.waits.push(setTimeout(function () { paintPlay(id); }, ms));
  }

  function queueBeat(id, n, when) {
    var ms = Math.max(0, (when - guitar.now()) * 1000);
    play.waits.push(setTimeout(function () {
      if (!play.on) return;
      var node = findChord(id);
      if (node) node.setAttribute('data-beat-now', String(n));
    }, ms));
  }

  function tickPlay() {
    if (!play.on) return;
    var horizon = guitar.now() + 0.25;
    while (play.nextTime < horizon) {
      var song = currentSong();
      if (!song) { stopPlay(); draw(false); return; }
      var data = readStore(song);
      var list = shownList(song, data);
      if (!list.length) { stopPlay(); draw(false); return; }
      if (play.index >= list.length) play.index = 0;
      var chord = list[play.index];
      var when = play.nextTime;
      var name = showChord(song, data, chord.written);
      var beats = beatsOf(data, chord.id);
      var beat = 60 / guitarPref.bpm;
      guitar.clipHits(guitarPref.bpm, guitarPref.levada, beats).forEach(function (hit) {
        guitar.strum(name, when + hit.at, hit.dir, data.capo);
      });
      for (var step = 0; step < beats; step++) {
        guitar.click(when + step * beat, step % 4 === 0);
        queueBeat(chord.id, step + 1, when + step * beat);
      }
      queueHighlight(chord.id, when);
      play.nextTime = when + beats * beat;
      play.index += 1;
    }
    play.timer = setTimeout(tickPlay, 60);
  }

  function startPlay(fromId) {
    var song = currentSong();
    var list = song ? shownList(song, readStore(song)) : [];
    if (!list.length) return;
    var index = 0;
    if (fromId) {
      for (var i = 0; i < list.length; i++) if (list[i].id === fromId) index = i;
    }
    stopRoll();
    guitar.unlock();
    stopPlay();
    play.on = true;
    play.index = index;
    play.waits = [];
    play.nextTime = guitar.now() + 0.08;
    tickPlay();
  }

  function hear(token, capo) {
    try { guitar.strum(token, 0, 1, capo || 0); } catch (error) { /* sem áudio */ }
  }

  function renderHome() {
    return el('main', { class: 'page home' }, [
      el('h1', { class: 'eyebrow' }, ['Caderno'])
    ].concat(songs.map(function (song, index) {
      var data = readStore(song);
      var capo = data.capo ? ' · capo ' + data.capo : '';
      return el('a', { class: 'home-song', href: '#/c/' + song.id }, [
        el('span', { class: 'ord' }, [index < 9 ? '0' + (index + 1) : String(index + 1)]),
        el('span', null, [
          el('h2', null, [song.title]),
          el('p', { class: 'home-meta' }, [song.artist]),
          isChart() ? el('p', { class: 'key-note' }, ['Tom ' + keyLabel(song, data.semi) + capo]) : null
        ])
      ]);
    })));
  }

  function renderToolbar(song, data) {
    var sounding = music.mod12(keyPc(song, data.semi) + data.capo);
    var soundName = music.spell(sounding, music.preferFlats(sounding));
    var bits = [
      stepper('Tom', keyLabel(song, data.semi), function () {
        data.semi = music.mod12(data.semi - 1);
        writeStore(song, data);
        draw(false);
      }, function () {
        data.semi = music.mod12(data.semi + 1);
        writeStore(song, data);
        draw(false);
      }, false),
      stepper('Capo', data.capo, function () {
        data.capo = Math.max(0, data.capo - 1);
        writeStore(song, data);
        draw(false);
      }, function () {
        data.capo = Math.min(7, data.capo + 1);
        writeStore(song, data);
        draw(false);
      }, data.capo === 0)
    ];
    if (data.capo > 0) bits.push(el('p', { class: 'sounding' }, ['Soa em ' + soundName]));
    if (data.semi !== 0) {
      bits.push(el('button', { class: 'linkish', type: 'button', onClick: function () {
        data.semi = 0;
        writeStore(song, data);
        draw(false);
      } }, ['Tom original']));
    }
    bits.push(el('div', { class: 'control' }, [
      el('span', { class: 'control-label' }, ['Rolar']),
      el('button', {
        class: 'step' + (roll.on ? ' is-on' : ''),
        type: 'button',
        'aria-label': roll.on ? 'Parar rolagem' : 'Rolar a cifra',
        'aria-pressed': roll.on ? 'true' : 'false',
        onClick: function () {
          if (roll.on) stopRoll();
          else startRoll();
          draw(false);
        }
      }, [roll.on ? '■' : '▶']),
      el('button', {
        class: 'step',
        type: 'button',
        'aria-label': 'Diminuir Rolar',
        disabled: roll.speed === 1 ? 'disabled' : null,
        onClick: function () {
          roll.speed = Math.max(1, roll.speed - 1);
          writeRoll();
          draw(false);
        }
      }, ['−']),
      el('span', { class: 'readout small', 'aria-live': 'polite' }, [String(roll.speed)]),
      el('button', {
        class: 'step',
        type: 'button',
        'aria-label': 'Aumentar Rolar',
        disabled: roll.speed === 8 ? 'disabled' : null,
        onClick: function () {
          roll.speed = Math.min(8, roll.speed + 1);
          writeRoll();
          draw(false);
        }
      }, ['+'])
    ]));
    return el('div', { class: 'toolbar' }, bits);
  }

  function renderPlaybar() {
    var levada = guitar.LEVADAS[guitarPref.levada] || guitar.LEVADAS[0];
    return el('div', { class: 'playbar' }, [
      el('button', {
        class: 'step wide' + (play.on ? ' is-on' : ''),
        type: 'button',
        'aria-label': play.on ? 'Parar a levada' : 'Tocar a levada',
        'aria-pressed': play.on ? 'true' : 'false',
        onClick: function () {
          if (play.on) stopPlay();
          else startPlay();
          draw(false);
        }
      }, [play.on ? 'Parar' : 'Tocar']),
      el('span', { class: 'control-label' }, ['Tempo']),
      el('button', {
        class: 'step', type: 'button', 'aria-label': 'Diminuir Tempo',
        disabled: guitarPref.bpm <= 48 ? 'disabled' : null,
        onClick: function () {
          guitarPref.bpm = Math.max(48, guitarPref.bpm - 4);
          writeGuitar();
          draw(false);
        }
      }, ['−']),
      el('span', { class: 'readout small', 'aria-live': 'polite' }, [String(guitarPref.bpm)]),
      el('button', {
        class: 'step', type: 'button', 'aria-label': 'Aumentar Tempo',
        disabled: guitarPref.bpm >= 168 ? 'disabled' : null,
        onClick: function () {
          guitarPref.bpm = Math.min(168, guitarPref.bpm + 4);
          writeGuitar();
          draw(false);
        }
      }, ['+']),
      el('button', {
        class: 'step wide', type: 'button', 'aria-label': 'Levada ' + levada.name,
        onClick: function () {
          guitarPref.levada = (guitarPref.levada + 1) % guitar.LEVADAS.length;
          writeGuitar();
          draw(false);
        }
      }, [levada.name])
    ]);
  }

  function renderLine(song, data, line, lineIndex) {
    var bare = line.parts.every(function (part) { return !part.text; });
    var chordCount = 0;
    var pairs = line.parts.map(function (part) {
      var chords = part.chords || (part.chord ? [part.chord] : []);
      function chordButton(id, written) {
        var name = showChord(song, data, written);
        var mark = data.marks[id] || '';
        var hold = beatsOf(data, id);
        var classes = 'chord';
        if (memory.selected === id) classes += ' is-on';
        if (memory.playingId === id) classes += ' is-play';
        return el('button', {
          class: classes,
          type: 'button',
          'data-occ': id,
          'data-beats': hold === 4 ? null : String(hold),
          'data-mark': mark || null,
          'aria-pressed': memory.selected === id ? 'true' : 'false',
          'aria-current': memory.playingId === id ? 'true' : null,
          'aria-label': name + (hold === 4 ? '' : ', ' + hold + ' tempos') + (mark ? ', marcado' : ''),
          onClick: function () {
            hear(name, data.capo);
            memory.selected = memory.selected === id ? null : id;
            draw(false);
          }
        }, [name]);
      }
      var buttons = [];
      chords.forEach(function (token) {
        var id = lineIndex + ':' + chordCount;
        chordCount += 1;
        buttons.push(chordButton(id, data.swaps[id] || token));
        (data.extras[id] || []).forEach(function (extra, index) {
          buttons.push(chordButton(id + '+' + index, extra));
        });
      });
      var row = buttons.length ? el('span', { class: 'chord-row' }, buttons) : el('span', { class: 'chord-spacer' });
      if (!part.text && bare) return buttons;
      return el('span', { class: 'pair' }, [row, part.text ? el('span', { class: 'words' }, [part.text]) : null]);
    });
    var flat = [];
    pairs.forEach(function (item) {
      if (Array.isArray(item)) item.forEach(function (button) { flat.push(button); });
      else flat.push(item);
    });
    return el('div', { class: 'line' + (bare ? ' bare' : '') }, flat);
  }

  function renderChart(song, data) {
    return el('div', { class: 'sheet' }, song.lines.map(function (line, index) {
      if (line.section) return el('h2', { class: 'section' }, [line.section]);
      if (line.gap) return el('div', { class: 'gap' });
      if (line.text) return el('p', { class: 'words' }, [line.text]);
      if (line.parts) return renderLine(song, data, line, index);
      return null;
    }).concat([
      el('p', { class: 'hint' }, ['Toque um acorde para ouvir e ajustar os tempos desse lugar.']),
      renderDiagrams(song, data)
    ]));
  }

  function renderDiagrams(song, data) {
    return el('section', { class: 'block', id: 'esquema' }, [
      el('h2', null, ['Esquema']),
      el('p', { class: 'note' }, ['Formas de ' + keyLabel(song, data.semi) + '.']),
      el('div', { class: 'catalog' }, uniqueNames(song, data).map(function (name) {
        return diagramCard(name, false, data.capo);
      })),
      el('h2', { class: 'section' }, ['Abertos']),
      el('div', { class: 'catalog' }, OPEN_CHORDS.map(function (name) {
        return diagramCard(name, false, data.capo);
      }))
    ]);
  }

  function renderEdit(song, data, shownName) {
    var id = memory.selected;
    var extra = id.indexOf('+') !== -1;
    var base = id.split('+')[0];
    var chart = chartToken(song, id);
    var field = el('input', {
      class: 'chord-edit',
      type: 'text',
      value: shownName,
      'aria-label': 'Nome do acorde',
      spellcheck: 'false',
      autocapitalize: 'off',
      autocomplete: 'off',
      onKeydown: function (event) {
        if (event.key === 'Enter') commit(false);
      }
    });
    function commit(insert) {
      var written = toWritten(song, data, field.value);
      if (!written) {
        field.classList.add('is-bad');
        return;
      }
      if (insert) {
        if (!data.extras[base]) data.extras[base] = [];
        data.extras[base].push(written);
        memory.selected = base + '+' + (data.extras[base].length - 1);
      } else if (extra) {
        data.extras[base][Number(id.split('+')[1])] = written;
      } else if (written === chart) {
        delete data.swaps[base];
      } else {
        data.swaps[base] = written;
      }
      writeStore(song, data);
      draw(false);
    }
    var kids = [
      field,
      el('button', { class: 'linkish', type: 'button', 'aria-label': 'Ouvir acorde', onClick: function () {
        hear(cleanChord(field.value) || shownName, data.capo);
      } }, ['Ouvir']),
      el('button', { class: 'linkish', type: 'button', 'aria-label': 'Trocar este acorde', onClick: function () { commit(false); } }, ['Trocar']),
      el('button', { class: 'linkish', type: 'button', 'aria-label': 'Posicionar acorde depois', onClick: function () { commit(true); } }, ['Depois'])
    ];
    if (extra || data.swaps[base]) {
      kids.push(el('button', {
        class: 'linkish',
        type: 'button',
        'aria-label': extra ? 'Tirar acorde' : 'Desfazer troca',
        onClick: function () {
          if (extra) {
            data.extras[base].splice(Number(id.split('+')[1]), 1);
            if (!data.extras[base].length) delete data.extras[base];
            memory.selected = base;
          } else delete data.swaps[base];
          writeStore(song, data);
          draw(false);
        }
      }, [extra ? 'Tirar' : 'Desfazer']));
    }
    var hold = beatsOf(data, id);
    function setBeats(next) {
      next = Math.max(1, Math.min(16, next));
      if (next === 4) delete data.beats[id];
      else data.beats[id] = next;
      writeStore(song, data);
      if (play.on) startPlay(id);
      draw(false);
    }
    return el('div', null, [
      el('div', { class: 'edit-row' }, [
        el('span', { class: 'control-label' }, ['Tempos']),
        el('button', {
          class: 'step', type: 'button', 'aria-label': 'Diminuir Tempos',
          disabled: hold <= 1 ? 'disabled' : null,
          onClick: function () { setBeats(hold - 1); }
        }, ['−']),
        el('span', { class: 'readout small', 'aria-live': 'polite' }, [String(hold)]),
        el('button', {
          class: 'step', type: 'button', 'aria-label': 'Aumentar Tempos',
          disabled: hold >= 16 ? 'disabled' : null,
          onClick: function () { setBeats(hold + 1); }
        }, ['+']),
        el('button', {
          class: 'linkish', type: 'button', 'aria-label': 'Tocar daqui',
          onClick: function () { startPlay(id); draw(false); }
        }, ['Daqui'])
      ]),
      el('div', { class: 'edit-row' }, kids)
    ]);
  }

  function renderTools(song, data, original, compact) {
    var name = showChord(song, data, original);
    var mark = data.marks[memory.selected] || '';
    var art = music.diagramSvg(name);
    var figure = el('div');
    if (!compact && art.svg) figure.innerHTML = art.svg;
    var swatches = MARKS.map(function (item) {
      return el('button', {
        class: 'swatch' + (mark === item.id ? ' is-on' : ''),
        type: 'button',
        'data-mark': item.id,
        'aria-label': item.label,
        'aria-pressed': mark === item.id ? 'true' : 'false',
        onClick: function () {
          data.marks[memory.selected] = item.id;
          writeStore(song, data);
          draw(false);
        }
      });
    });
    var sounding = '';
    if (data.capo > 0) {
      var pc = music.mod12(keyPc(song, data.semi) + data.capo);
      sounding = 'Com capo na ' + data.capo + 'ª, soa ' + music.transposeChord(name, data.capo, music.preferFlats(pc)) + '.';
    }
    return el('div', null, [
      compact ? null : el('div', { class: 'inspector-head' }, [
        el('h2', null, [name]),
        el('button', { class: 'linkish', type: 'button', onClick: function () {
          memory.selected = null;
          draw(false);
        } }, ['Fechar'])
      ]),
      renderEdit(song, data, name),
      compact ? el('p', { class: 'spoken' }, ['Marcar ' + name]) : el('p', { class: 'spoken' }, [art.spoken + (art.note ? ' ' + art.note : '')]),
      compact ? null : figure,
      sounding ? el('p', { class: 'note' }, [sounding]) : null,
      el('div', { class: 'tools' }, swatches.concat([
        el('button', { class: 'linkish', type: 'button', onClick: function () {
          delete data.marks[memory.selected];
          writeStore(song, data);
          draw(false);
        } }, ['Limpar']),
        el('button', { class: 'linkish', type: 'button', onClick: function () {
          var paint = data.marks[memory.selected] || '';
          music.eachChord(song.lines, function (token, id) {
            if (token !== original) return;
            if (paint) data.marks[id] = paint;
            else delete data.marks[id];
          });
          writeStore(song, data);
          draw(false);
        } }, ['Todos os ' + name])
      ]))
    ]);
  }

  function renderInspector(song, data) {
    var original = memory.selected ? findToken(song, memory.selected) : null;
    var open = !!original;
    var kids = [el('p', { class: 'eyebrow' }, ['Formas'])];
    if (wideQuery.matches) {
      var selectedName = original ? showChord(song, data, original) : '';
      kids.push(el('div', { class: 'shapes' }, uniqueNames(song, data).map(function (name) {
        return diagramCard(name, name === selectedName, data.capo);
      })));
      if (open) kids.push(renderTools(song, data, original, true));
    } else if (open) {
      kids = [renderTools(song, data, original)];
    }
    return el('aside', { class: 'inspector' + ((open || wideQuery.matches) ? ' open' : '') }, kids);
  }

  function renderSong(song) {
    var data = readStore(song);
    return el('main', { class: 'page' }, [
      el('div', { class: 'top' }, [
        el('a', { href: '#/inicio' }, ['Caderno']),
        el('a', { href: lyricHref('#/c/' + song.id) }, ['Letra']),
        el('button', { class: 'text-link', type: 'button', onClick: function () {
          var was = roll.on;
          stopRoll();
          if (was) draw(false);
          var node = document.getElementById('esquema');
          if (node) node.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } }, ['Esquema'])
      ]),
      el('h1', { class: 'song-title' }, [song.title]),
      el('p', { class: 'byline' }, [song.artist]),
      el('div', { class: 'stage' }, [
        el('div', null, [renderToolbar(song, data), renderChart(song, data)]),
        renderInspector(song, data)
      ]),
      renderPlaybar()
    ]);
  }

  function renderEsquema() {
    var song = songs[0];
    var data = readStore(song);
    return el('main', { class: 'page' }, [
      el('div', { class: 'top' }, [
        el('a', { href: '#/inicio' }, ['Caderno']),
        el('a', { href: '#/c/' + song.id }, ['Cifra'])
      ]),
      el('h1', { class: 'song-title' }, ['Esquema']),
      el('p', { class: 'byline' }, ['Formas para consultar na hora.']),
      renderToolbar(song, data),
      el('section', { class: 'block' }, [
        el('h2', null, ['Nesta cifra']),
        el('p', { class: 'note' }, ['Formas de ' + keyLabel(song, data.semi) + '.']),
        el('div', { class: 'catalog' }, uniqueNames(song, data).map(function (name) {
          return diagramCard(name, false, data.capo);
        }))
      ]),
      el('section', { class: 'block' }, [
        el('h2', null, ['Abertos']),
        el('div', { class: 'catalog' }, OPEN_CHORDS.map(function (name) {
          return diagramCard(name, false, data.capo);
        }))
      ])
    ]);
  }

  function sectionHasWords(lines, index) {
    for (var i = index + 1; i < lines.length; i++) {
      var line = lines[i];
      if (line.section) return false;
      if (line.text) return true;
      if (line.parts && line.parts.some(function (part) { return part.text; })) return true;
    }
    return false;
  }

  function renderLyrics(song) {
    var blocks = [];
    song.lines.forEach(function (line, index) {
      if (line.section) {
        if (sectionHasWords(song.lines, index)) blocks.push(el('h2', { class: 'section' }, [line.section]));
        return;
      }
      if (line.text) {
        blocks.push(el('p', { class: 'words lyric-line' }, [line.text]));
        return;
      }
      if (!line.parts) return;
      var text = line.parts.map(function (part) { return part.text; }).filter(Boolean).join(' ');
      if (text) blocks.push(el('p', { class: 'words lyric-line' }, [text]));
    });
    return el('main', { class: 'page lyric' }, [
      el('div', { class: 'top' }, [
        el('a', { href: '#/inicio' }, ['Caderno']),
        el('a', { href: chartHref('#/c/' + song.id) }, ['Cifra'])
      ]),
      el('h1', { class: 'song-title' }, [song.title]),
      el('p', { class: 'byline' }, [song.artist])
    ].concat(blocks));
  }

  function render(view) {
    if (view.name === 'song') {
      var song = songById(view.id);
      if (!song) return renderHome();
      return isChart() ? renderSong(song) : renderLyrics(song);
    }
    if (view.name === 'esquema') return renderEsquema();
    return renderHome();
  }

  function draw(resetScroll) {
    var y = resetScroll ? 0 : window.scrollY;
    var view = route();
    var song = view.name === 'song' ? songById(view.id) : null;
    var selected = song && memory.selected && findToken(song, memory.selected);
    document.body.classList.toggle('has-sheet', !!(selected && !wideQuery.matches));
    app.replaceChildren(render(view));
    document.title = view.name === 'esquema' ? 'Esquema' : (song ? song.title : 'Cifras');
    window.scrollTo(0, resetScroll ? 0 : y);
    if (memory.selected && !wideQuery.matches) placeInBand(findChord(memory.selected));
  }

  window.addEventListener('hashchange', function () {
    memory.selected = null;
    stopRoll();
    stopPlay();
    draw(true);
  });
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && memory.selected) {
      memory.selected = null;
      draw(false);
    }
  });
  wideQuery.addEventListener('change', function () { draw(false); });
  readRoll();
  readGuitar();
  draw(true);
})();
