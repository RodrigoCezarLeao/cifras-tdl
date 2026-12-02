(function (root) {
  var LEVADAS = [
    { name: 'Reta', steps: [0, 1, 2, 3], dirs: [1, 1, 1, 1] },
    { name: 'Violão', steps: [0, 1, 1.5, 2, 2.5, 3], dirs: [1, 1, -1, -1, 1, -1] },
    { name: 'Balada', steps: [0, 2], dirs: [1, 1] }
  ];
  var audio = { ctx: null, out: null };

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

  function unlock() {
    var Ctx = root.AudioContext || root.webkitAudioContext;
    if (!Ctx) return null;
    if (!audio.ctx) audio.ctx = new Ctx();
    if (audio.ctx.state === 'suspended') audio.ctx.resume();
    if (!audio.out) {
      audio.out = audio.ctx.createGain();
      audio.out.gain.value = 0.42;
      var body = audio.ctx.createBiquadFilter();
      body.type = 'peaking';
      body.frequency.value = 2200;
      body.Q.value = 0.7;
      body.gain.value = 5;
      audio.out.connect(body);
      body.connect(audio.ctx.destination);
    }
    return audio.ctx;
  }

  function now() {
    return audio.ctx ? audio.ctx.currentTime : 0;
  }

  function pluck(ctx, freq, when, velocity) {
    var rate = ctx.sampleRate;
    var period = Math.max(2, Math.round(rate / freq));
    var length = period * 3;
    var impulse = ctx.createBuffer(1, length, rate);
    var data = impulse.getChannelData(0);
    for (var i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * velocity * (1 - i / length);
    var noise = ctx.createBufferSource();
    noise.buffer = impulse;
    var delay = ctx.createDelay(1);
    delay.delayTime.value = period / rate;
    var filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = Math.min(4200, freq * 6);
    var feedback = ctx.createGain();
    feedback.gain.setValueAtTime(0.97, when);
    feedback.gain.exponentialRampToValueAtTime(0.2, when + 1.8);
    noise.connect(delay);
    delay.connect(filter);
    filter.connect(feedback);
    feedback.connect(delay);
    filter.connect(audio.out);
    noise.start(when);
    noise.stop(when + 0.05);
    setTimeout(function () {
      try {
        noise.disconnect();
        delay.disconnect();
        filter.disconnect();
        feedback.disconnect();
      } catch (error) { /* already stopped */ }
    }, Math.max(0, (when - ctx.currentTime) * 1000) + 2600);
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
      pluck(ctx, 440 * Math.pow(2, (midi - 69) / 12), start + index * 0.016, 1);
    });
  }

  var api = {
    LEVADAS: LEVADAS,
    hitTimes: hitTimes,
    barSeconds: barSeconds,
    clipHits: clipHits,
    unlock: unlock,
    now: now,
    strum: strum,
    click: click
  };
  root.CifrasGuitar = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
