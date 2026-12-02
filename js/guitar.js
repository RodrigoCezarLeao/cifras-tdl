(function (root) {
  var LEVADAS = [
    { name: 'Reta', steps: [0, 1, 2, 3], dirs: [1, 1, 1, 1] },
    { name: 'Violão', steps: [0, 1, 1.5, 2, 2.5, 3], dirs: [1, 1, -1, -1, 1, -1] },
    { name: 'Balada', steps: [0, 2], dirs: [1, 1] }
  ];
  var NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
  var LOW = 40;
  var HIGH = 91;
  var audio = { ctx: null, out: null };
  var decoded = {};
  var seen = {};
  var queue = [];
  var active = 0;
  var sampleBase = 'samples/';
  if (typeof document !== 'undefined' && document.currentScript && document.currentScript.src) {
    sampleBase = document.currentScript.src.replace(/js\/guitar\.js[^/]*$/, 'samples/');
  }

  function hitTimes(bpm, index) {
    var beat = 60 / Math.max(1, bpm);
    var levada = LEVADAS[index] || LEVADAS[0];
    return levada.steps.map(function (step, i) {
      return { at: step * beat, dir: levada.dirs[i] };
    });
  }

  function barSeconds(bpm) {
    return 4 * 60 / Math.max(1, bpm);
  }

  function clipHits(bpm, index, beats) {
    var beat = 60 / Math.max(1, bpm);
    var span = Math.max(1, beats) * beat;
    var pattern = hitTimes(bpm, index);
    var bar = barSeconds(bpm);
    var out = [];
    for (var start = 0; start + 0.001 < span; start += bar) {
      pattern.forEach(function (hit) {
        var at = start + hit.at;
        if (at < span - 0.001) out.push({ at: at, dir: hit.dir });
      });
    }
    return out;
  }

  function clampMidi(midi) {
    midi = Math.round(midi);
    if (midi < LOW) return LOW;
    if (midi > HIGH) return HIGH;
    return midi;
  }

  function noteFile(midi) {
    midi = clampMidi(midi);
    return NAMES[midi % 12] + (Math.floor(midi / 12) - 1) + '.mp3';
  }

  function unlock() {
    var Ctx = root.AudioContext || root.webkitAudioContext;
    if (!Ctx) return null;
    if (!audio.ctx) audio.ctx = new Ctx();
    if (audio.ctx.state === 'suspended') audio.ctx.resume();
    if (!audio.out) {
      audio.out = audio.ctx.createGain();
      audio.out.gain.value = 0.9;
      audio.out.connect(audio.ctx.destination);
    }
    return audio.ctx;
  }

  function now() {
    return audio.ctx ? audio.ctx.currentTime : 0;
  }

  function startBuf(buf, when) {
    var ctx = audio.ctx;
    if (!ctx || !buf) return;
    var src = ctx.createBufferSource();
    var gain = ctx.createGain();
    var t = typeof when === 'number' ? when : ctx.currentTime;
    if (t < ctx.currentTime) t = ctx.currentTime;
    src.buffer = buf;
    // Amostras batem perto de 0.13. 1.8 deixa o rasqueado na frente do clique.
    gain.gain.setValueAtTime(1.8, t);
    src.connect(gain);
    gain.connect(audio.out);
    src.start(t);
  }

  function decode(ctx, raw) {
    return new Promise(function (resolve, reject) {
      ctx.decodeAudioData(raw.slice(0), resolve, function () {
        reject(new Error('decode'));
      });
    });
  }

  function load(midi) {
    var ctx = audio.ctx;
    active += 1;
    fetch(sampleBase + noteFile(midi)).then(function (res) {
      if (!res.ok) throw new Error('amostra');
      return res.arrayBuffer();
    }).then(function (raw) {
      return decode(ctx, raw);
    }).then(function (buf) {
      decoded[midi] = buf;
      var waiters = decoded['w' + midi] || [];
      decoded['w' + midi] = [];
      var newest = -1;
      waiters.forEach(function (when) {
        if (when > newest) newest = when;
      });
      waiters.forEach(function (when) {
        if (when >= newest - 0.2) startBuf(buf, when);
      });
    }).catch(function () {
      delete seen[midi];
    }).then(function () {
      active -= 1;
      pump();
    });
  }

  function pump() {
    if (!audio.ctx) return;
    while (active < 4 && queue.length) load(queue.shift());
  }

  function request(midi, front) {
    midi = clampMidi(midi);
    if (decoded[midi]) return;
    var at = queue.indexOf(midi);
    if (at !== -1) {
      if (front) {
        queue.splice(at, 1);
        queue.unshift(midi);
      }
      pump();
      return;
    }
    if (seen[midi]) return;
    seen[midi] = 1;
    if (front) queue.unshift(midi);
    else queue.push(midi);
    pump();
  }

  function prefetch() {
    for (var midi = LOW; midi <= HIGH; midi++) request(midi, false);
  }

  function click(when, accent) {
    var ctx = unlock();
    if (!ctx) return;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = accent ? 1400 : 880;
    var t = typeof when === 'number' ? when : ctx.currentTime;
    if (t < ctx.currentTime) t = ctx.currentTime;
    gain.gain.setValueAtTime(accent ? 0.14 : 0.05, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.05);
  }

  function strum(token, when, dir, capo) {
    var ctx = unlock();
    var music = root.CifrasMusic;
    if (!ctx || !music) return;
    var notes = music.pitchesOf(token, capo || 0);
    if (!notes.length) return;
    var ordered = dir < 0 ? notes.slice().reverse() : notes.slice();
    var start = typeof when === 'number' ? when : ctx.currentTime;
    if (start < ctx.currentTime) start = ctx.currentTime;
    ordered.forEach(function (midi, index) {
      var at = start + index * 0.022;
      var key = clampMidi(midi);
      if (decoded[key]) startBuf(decoded[key], at);
      else {
        if (!decoded['w' + key]) decoded['w' + key] = [];
        decoded['w' + key].push(at);
        request(key, true);
      }
    });
    prefetch();
  }

  var api = {
    LEVADAS: LEVADAS,
    hitTimes: hitTimes,
    barSeconds: barSeconds,
    clipHits: clipHits,
    noteFile: noteFile,
    unlock: unlock,
    now: now,
    strum: strum,
    click: click
  };
  root.CifrasGuitar = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
