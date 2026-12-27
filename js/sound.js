// 効果音はその場で合成する。音声ファイルは使わない。
const Sound = (() => {
  let ctx, off = false;
  function tone(f, at, dur, type = 'triangle', vol = .16) {
    const o = ctx.createOscillator(), v = ctx.createGain(), t = ctx.currentTime + at;
    o.type = type; o.frequency.value = f;
    v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(v).connect(ctx.destination); o.start(t); o.stop(t + dur);
  }
  const S = {
    tap: () => tone(620, 0, .06),
    ding: () => { tone(1319, 0, .5, 'sine'); tone(1047, .18, .7, 'sine'); },
    tick: () => tone(880, 0, .05, 'square', .05),
    ask: () => { tone(196, 0, .18, 'sawtooth', .1); tone(185, .16, .35, 'sawtooth', .1); },
    stop: () => tone(70, 0, .5, 'sawtooth', .2),
    ok: () => [523, 659, 784].forEach((f, i) => tone(f, i * .08, .2)),
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .11, .35)),
    lose: () => [392, 370, 349, 262].forEach((f, i) => tone(f, i * .2, .35, 'sawtooth', .08)),
  };
  function play(n) {
    if (off) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      S[n]();
    } catch (e) { /* 音が出せない環境でも遊べる */ }
  }
  const buzz = p => { if (!off) try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
  return { play, buzz, get off() { return off; }, set off(v) { off = v; } };
})();
