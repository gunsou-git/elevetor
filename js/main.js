{
  const $ = i => document.getElementById(i);
  const { RULE, pick, shuffle } = Logic;
  const URL_PAGE = 'https://gunsou-git.github.io/elevetor/';

  // ---- 保存（この端末の中だけ） ----
  const KEY = 'iiwake-v2';
  const DB = { best: 0, weeks: 0, done: 0, shares: 0, mute: false, week: null, daily: null };
  try { Object.assign(DB, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) {} };

  // S = {mode, day, order, haps, log, retried}
  let S = null, R = null, raf = 0, opened = false;
  const boss = () => BOSSES[S.order[S.day]];
  const alive = r => R === r; // 画面を離れたあとの遅延処理を止める
  const later = (r, ms, f) => setTimeout(() => alive(r) && f(), ms);

  function days() {
    $('days').hidden = !S || S.mode !== 'week';
    if (!$('days').hidden) $('days').innerHTML = DAYS.map((d, i) => {
      const e = S.log[i];
      return `<span class="${e ? (e.pass ? 'ok' : 'ng') : i === S.day ? 'now' : ''}" aria-label="${d}曜${e ? (e.pass ? ' 成立' : ' 失敗') : ''}">${d}</span>`;
    }).join('');
  }
  function mute() {
    Sound.off = DB.mute;
    $('mute').setAttribute('aria-pressed', DB.mute);
    $('mute').innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="#3b1021" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9Z" fill="#3b1021"/>${DB.mute ? '<path d="M17 9l5 6M22 9l-5 6"/>' : '<path d="M17 9q2 3 0 6M20 6q4 6 0 12"/>'}</svg>`;
  }
  $('mute').onclick = () => { DB.mute = !DB.mute; save(); mute(); Sound.play('tap'); };

  const say = t => { $('say').textContent = t; };
  const chip = (t, c = '') => $('chips').insertAdjacentHTML('beforeend', `<span class="${c}">${t}</span>`);
  function show(play) { $('play').hidden = !play; $('panel').hidden = play; }

  // ---- 1日 ----
  function begin() {
    const b = boss(), daily = S.mode === 'daily', r = daily ? Logic.rng(S.date * 7 + 3) : Math.random;
    const past = S.log.filter(e => e.cards);
    R = {
      b, r, left: RULE.limit, last: 0, freeze: 0, sel: [null, null, null], redrawn: false, phase: 'pick', tick: 6,
      pass: Logic.passLine(S.log),
      guest: daily || S.day ? Logic.makeGuest(b, daily ? (S.date % 2) : S.day, r) : null, guestIn: false,
      hap: daily ? null : S.haps[S.day], hapIn: false, witness: null, blocked: [],
      used: past.flatMap(e => e.cards.map(c => c.x)),
    };
    // 「本人登場」は過去の嘘の1枚目から選ぶ。嘘がなければ急停止に替える
    if (R.hap === 'witness') {
      if (past.length) { // 乗客の話題と重ならない人を優先する
        const c = past.map(e => e.cards[0]), o = c.filter(x => !R.guest || x.k !== R.guest.k); R.star = pick(o.length ? o : c);
      } else R.hap = 'stop';
    }
    $('lift').className = 'lift open';
    $('guest').classList.remove('in'); $('crowd').classList.remove('in');
    $('chips').innerHTML = ''; $('act').hidden = false;
    Art.me(0); Art.boss(b, 0); Art.crowd();
    if (R.guest) Art.guest(R.guest.good ? 'good' : 'bad');
    say(pick(LINES.open));
    $('hint').innerHTML = `<b><span>${daily ? '今日の' : DAYS[S.day] + '曜の'}${b.n}</span><span>${R.pass}点で成立</span></b>${pick(b.hints, r)}`;
    show(true); days(); newHand(); Sound.play('ding');
    window.scrollTo(0, 0);
    const me = R; later(me, 500, () => $('lift').classList.remove('open'));
    cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }
  function newHand() { R.hand = Logic.deal(R.b, R.r, R.used); R.sel = [null, null, null]; R.blocked = []; cards(); }
  function cards() {
    $('cards').className = '';
    $('cards').innerHTML = R.hand.map((row, i) => `<div class="row" role="group" aria-label="${SLOT[i]}">${row.map((c, j) => {
      const no = R.blocked[i] === j;
      return `<button data-i="${i}" data-j="${j}" aria-pressed="${R.sel[i] === j}" class="${no ? 'blocked' : ''}" ${no ? 'disabled' : ''}>${no ? '人の背中で<br>見えない' : c.x}</button>`;
    }).join('')}</div>`).join('');
    state();
  }
  function state() { $('speak').disabled = R.sel.includes(null); $('redraw').disabled = R.redrawn || R.left <= 6; }
  $('cards').onclick = e => {
    const t = e.target.closest('button'); if (!t || !R || t.disabled) return;
    if (R.phase === 'ask') return answer(+t.dataset.o);
    if (R.phase !== 'pick') return;
    const i = +t.dataset.i, j = +t.dataset.j;
    R.sel[i] = R.sel[i] === j ? null : j;
    t.parentNode.querySelectorAll('button').forEach((x, n) => x.setAttribute('aria-pressed', R.sel[i] === n));
    Sound.play('tap'); state();
  };
  $('redraw').onclick = () => { if (R && R.phase === 'pick' && !R.redrawn) { R.redrawn = true; R.left -= 5; newHand(); Sound.play('tap'); } };
  $('speak').onclick = () => { if (R && R.phase === 'pick' && !R.sel.includes(null)) speak(); };

  function loop(t) {
    if (!R) return;
    const dt = R.last ? Math.min(.1, (t - R.last) / 1000) : 0; R.last = t;
    if (R.phase === 'pick') {
      if (R.freeze > 0) { R.freeze -= dt; if (R.freeze <= 0) restart(); }
      else R.left -= dt;
      const p = 1 - Math.max(0, R.left) / RULE.limit;
      $('time').style.transform = `scaleX(${1 - p})`;
      $('floor').textContent = Math.min(30, 1 + Math.floor(p * 29)) + 'F';
      if (R.guest && !R.guestIn && R.left < 21) guestIn();
      if (R.hap && !R.hapIn && R.left < 13) happen();
      if (R.left < R.tick && R.left > 0) { R.tick = Math.ceil(R.left) - 1; Sound.play('tick'); $('redraw').disabled = true; }
      if (R.left <= 0) R.sel.includes(null) ? settle(true) : speak();
    } else if (R.phase === 'ask') {
      R.left -= dt;
      $('time').style.transform = `scaleX(${Math.max(0, R.left / RULE.askSec)})`;
      if (R.left <= 0) answer(-1);
    }
    raf = requestAnimationFrame(loop);
  }

  function door() { const me = R; $('lift').classList.add('open'); Sound.play('ding'); later(me, 700, () => $('lift').classList.remove('open')); }
  function guestIn() {
    const { k, good } = R.guest; R.guestIn = true; door(); $('guest').classList.add('in');
    say(good ? `同僚「朝から${TOPIC[k]}の話で大盛り上がりでしたね」` : `総務「${TOPIC[k]}の言い訳、今月もう8件目です」`);
    chip(`${TOPIC[k]}の話が${good ? '有利' : '不利'}`, good ? 'good' : 'bad');
  }
  function happen() {
    R.hapIn = true;
    if (R.hap === 'stop') {
      R.freeze = 5; $('lift').classList.add('stop'); $('time').parentNode.classList.add('frozen');
      say('ガコン。急停止した。今のうちに考えろ！'); chip('急停止で時間が止まった', 'good');
      Sound.play('stop'); Sound.buzz([80, 40, 80]);
    } else if (R.hap === 'full') {
      door(); $('crowd').classList.add('in');
      // 選んだカードは隠さない
      R.blocked = R.hand.map((row, i) => pick([0, 1, 2].filter(j => j !== R.sel[i])));
      say('どっと人が乗ってきて、カードが見えない！'); chip('満員', 'bad'); cards();
    } else {
      const { k, x } = R.star, me = R; R.witness = k;
      $('guest').classList.remove('in'); door();
      later(me, 350, () => { Art.guest(k); $('guest').classList.add('in'); });
      say(`あの「${x.replace(/が$/, '')}」が乗ってきた…！`); chip(`本人登場 ${TOPIC[k]}の話が不利`, 'bad'); Sound.buzz(120);
    }
  }
  function restart() { R.freeze = 0; $('lift').classList.remove('stop'); $('time').parentNode.classList.remove('frozen'); if (R.phase === 'pick') say('動き出した。さあ、続きを。'); }

  // ---- 言い切ったあと：採点と、過去の嘘への追及 ----
  function speak() {
    restart();
    R.cards = R.sel.map((j, i) => R.hand[i][j]);
    R.text = R.cards.map(c => c.x).join('');
    const prev = S.day && S.log[S.day - 1] && S.log[S.day - 1].cards || [];
    R.rows = Logic.judge({ ks: R.cards.map(c => c.k), boss: R.b, guest: R.guestIn ? R.guest : null, witness: R.witness, prev: prev.map(c => c.k), left: R.left });
    R.asks = S.mode === 'week' ? Logic.makeAsks(S.log, RULE.asks[S.day]) : [];
    R.right = 0; R.wrong = 0;
    nextAsk();
  }
  function nextAsk() {
    if (!R.asks.length) return settle(false);
    const q = R.q = R.asks.shift();
    R.phase = 'ask'; R.left = RULE.askSec; $('act').hidden = true;
    say(LINES.ask[q.slot](DAYS[q.day])); Sound.play('ask'); Art.boss(R.b, -1); $('chips').innerHTML = ''; chip('前の嘘と、つじつまを合わせろ', 'bad');
    $('cards').className = 'ask';
    $('cards').innerHTML = q.options.map((o, i) => `<button data-o="${i}">${o.replace(/、$/, '')}</button>`).join('');
  }
  function answer(i) {
    const q = R.q, ok = q.options[i] === q.answer, me = R;
    R.phase = 'wait'; ok ? R.right++ : R.wrong++;
    $('cards').querySelectorAll('button').forEach((x, n) => { x.disabled = true; if (q.options[n] === q.answer) x.className = 'right'; else if (n === i) x.className = 'wrong'; });
    say(i < 0 ? '…答えられないのか。' : pick(ok ? LINES.askOk : LINES.askNg));
    Sound.play(ok ? 'ok' : 'stop'); if (!ok) Sound.buzz(150);
    later(me, 1100, nextAsk);
  }

  function settle(silent) {
    restart(); R.phase = 'done'; cancelAnimationFrame(raf);
    if (silent) { R.text = 'あの、その、えーと……'; R.rows = [['言い切る前に30階へ到着', 0]]; R.cards = null; R.wrong = 0; }
    if (R.right) R.rows.push(['つじつまが合った', RULE.askOk * R.right]);
    if (R.wrong) R.rows.push(['つじつまが合わない', RULE.askNg * R.wrong]);
    const pt = silent ? 0 : Logic.total(R.rows), pass = pt >= R.pass;
    S.log[S.day] = { pt, pass, text: R.text, cards: R.cards, boss: R.b.n, wrong: R.wrong || 0, rows: R.rows, line: R.pass };
    $('floor').textContent = '30F'; $('lift').className = 'lift open ' + (pass ? 'happy' : 'angry');
    $('chips').innerHTML = '';
    Art.boss(R.b, pass ? 1 : -1); Art.me(pass ? 1 : -1);
    say(silent ? LINES.silent : pick(pt >= 95 ? LINES.great : pass ? LINES.win : pt >= R.pass - 20 ? LINES.near : LINES.lose));
    Sound.play(pass ? 'win' : 'lose'); Sound.buzz(pass ? 60 : [100, 60, 200]);
    if (S.mode === 'daily') { DB.daily = { date: S.date, ...S.log[0] }; save(); }
    else keep();
    days(); S.mode === 'daily' ? dailyPanel() : dayPanel();
  }
  const keep = () => { DB.week = S; save(); };

  const rowsHTML = rows => `<ul>${rows.map(x => `<li><span>${x[0]}</span><b>${x[1] > 0 ? '+' : ''}${x[1]}</b></li>`).join('')}</ul>`;
  const verdict = e => `<h2>${e.pass ? '言い訳成立！' : '言い訳失敗…'}</h2><p class="quote">「${e.text}」</p><div><span class="big">${e.pt}</span> 点の納得度（${e.line}点で成立）</div>${rowsHTML(e.rows)}`;
  const book = () => `<div class="book"><h3>嘘の手帳</h3><ul>${S.log.map((e, i) => `<li><b>${DAYS[i]}</b><span>${e.cards ? e.text : '（何も言えなかった）'}</span></li>`).join('')}</ul></div>`;
  function panel(html, acts) {
    show(false); $('panel').innerHTML = html;
    Object.entries(acts).forEach(([i, f]) => { const x = $(i); if (x) x.onclick = () => { Sound.play('tap'); f(); }; });
    const first = $('panel').querySelector('.go'); if (first && opened) first.focus({ preventScroll: true });
    opened = true;
  }

  // 広告はAndroidアプリだけ。各曜日1回まで、動画を最後まで見ると言い直せる
  const app = window.AndroidApp && window.AndroidApp.showAd ? window.AndroidApp : null;
  const redo = () => { S.log.length = S.day; keep(); begin(); };
  window.onAdReady = () => { const b = $('adretry'); if (b) b.hidden = false; };
  window.onAdResult = ok => {
    const b = $('adretry'); if (!b || !S) return;
    if (ok) { S.adDay = S.day; return redo(); }
    b.disabled = false; b.textContent = '最後まで見ると言い直せます'; b.hidden = !app.adReady();
  };
  function watch() { const b = $('adretry'); b.disabled = true; b.textContent = '動画を開いています…'; app.showAd(); }

  function dayPanel() {
    const e = S.log[S.day], last = S.day === 4, n = last ? 0 : RULE.asks[S.day + 1];
    const up = Logic.suspicion(S.log), next = Logic.passLine(S.log);
    panel(`${verdict(e)}
      <button class="go" id="next">${last ? '今週の結果を見る' : '翌朝も遅刻する'}</button>
      ${!e.pass && !S.retried ? '<button class="sub" id="retry">もう一度言い直す（週に1回だけ）</button>' : ''}
      ${!e.pass && S.retried && app && S.adDay !== S.day ? `<button class="sub" id="adretry" ${app.adReady() ? '' : 'hidden'}>動画広告を見て言い直す</button>` : ''}
      ${last ? '' : book()}
      ${n ? `<p class="note">明日の上司は、手帳の嘘について${n}回問い詰めてくる。覚えておこう。</p>` : ''}
      ${up && !last ? `<p class="note">疑われている。明日の合格ラインは${next}点。</p>` : ''}`, {
      next: () => { S.day++; keep(); S.day < 5 ? begin() : end(); },
      retry: () => { S.retried = true; redo(); },
      adretry: watch,
    });
  }

  function end() {
    R = null; cancelAnimationFrame(raf);
    const sum = S.log.reduce((s, x) => s + x.pt, 0), w = S.log.filter(x => x.pass).length;
    const top = [...S.log].sort((p, q) => q.pt - p.pt)[0], rank = RANKS[w], isBest = sum > DB.best;
    if (!S.closed) { S.closed = true; DB.done++; DB.best = Math.max(DB.best, sum); }
    DB.week = null; save(); days(); say(w === 5 ? '来週も、期待しているよ。' : '来週は、定時に来なさい。'); $('chips').innerHTML = '';
    const text = `言い訳エレベーター\n称号「${rank}」 ${sum}/500点\n${S.log.map(x => x.pass ? '🟩' : '🟥').join('')}\n今週の名言い訳「${top.text}」\n${URL_PAGE}`;
    panel(`<h2>${rank}</h2><div><span class="big">${sum}</span> / 500点</div>
      <p>5日中${w}日成立。${isBest ? '自己ベスト更新！' : `自己ベスト ${DB.best}点`}</p>
      <h3>今週の名言い訳</h3><p class="quote">「${top.text}」</p>
      <button class="go" id="again">もう1週間遅刻する</button><button class="sub" id="share">結果をシェア</button><button class="sub" id="home">タイトルへ</button>${book()}`,
      { again: fresh, share: () => share(text), home: title });
  }

  function dailyPanel() {
    const e = DB.daily, d = String(e.date), day = `${+d.slice(4, 6)}/${+d.slice(6)}`;
    const text = `今日の言い訳 ${day}（相手：${e.boss}）\n「${e.text}」\n納得度 ${e.pt}点 ${e.pass ? '🟩成立' : '🟥失敗'}\n${URL_PAGE}`;
    panel(`${verdict(e)}<button class="go" id="share">結果をシェア</button><button class="sub" id="home">タイトルへ</button><p class="note">上司と手札は全員同じ。お題は毎日0時に変わる。</p>`, { share: () => share(text), home: title });
  }

  async function share(text) {
    const b = $('share'); DB.shares++; save();
    if (window.AndroidApp) return window.AndroidApp.share(text);
    if (navigator.share && matchMedia('(pointer:coarse)').matches) {
      try { return await navigator.share({ text }); } catch (e) { if (e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(text); b.textContent = 'コピーしました'; }
    catch (e) { b.textContent = 'コピーできませんでした'; }
  }

  // ---- 入口 ----
  function fresh() {
    DB.weeks++;
    S = { mode: 'week', day: 0, order: shuffle([0, 1, 2, 3, 4]), haps: [null, null, ...shuffle(['stop', 'full', 'witness'])], log: [], retried: false };
    keep(); begin();
  }
  function daily() {
    const date = Logic.dateKey();
    if (DB.daily && DB.daily.date === date) {
      S = { mode: 'daily' }; const b = BOSSES.find(x => x.n === DB.daily.boss);
      Art.boss(b, DB.daily.pass ? 1 : -1); Art.me(DB.daily.pass ? 1 : -1); say('今日の言い訳は、もう聞いた。'); return dailyPanel();
    }
    S = { mode: 'daily', date, day: 0, order: [Math.floor(Logic.rng(date)() * BOSSES.length)], log: [] }; begin();
  }
  function resume() { S = DB.week; if (S.log[S.day]) S.day++; S.day < 5 ? begin() : end(); }

  function title() {
    R = null; S = null; cancelAnimationFrame(raf); days();
    $('lift').className = 'lift'; $('chips').innerHTML = ''; $('floor').textContent = '1F';
    $('guest').classList.remove('in'); $('crowd').classList.remove('in'); $('time').parentNode.classList.remove('frozen');
    Art.me(0); Art.boss(BOSSES[0], 0); say('で、なぜ遅刻したの？');
    const w = DB.week, d = w && (w.log[w.day] ? w.day + 1 : w.day), done = DB.daily && DB.daily.date === Logic.dateKey();
    panel(`<h2>30階に着くまでに、<br>言い訳を。</h2>
      ${w ? `<button class="go" id="resume">${d < 5 ? DAYS[d] + '曜から続ける' : '今週の結果を見る'}</button><button class="sub" id="start">月曜からやり直す</button>` : '<button class="go" id="start">エレベーターに乗る</button>'}
      <button class="sub" id="daily">今日の言い訳${done ? '（結果を見る）' : '（1日1回）'}</button>
      <ol><li>ヒントから、上司の好きな話と苦手な話を読む</li><li>各段から1枚ずつ、計3枚のカードを選ぶ</li><li>30秒以内に言い切る。早いほど高得点</li></ol>
      <details><summary>点の取り方</summary><p>同じ話題で3枚そろえると+25点。3枚ともばらばらでも、変なのに言い切ったので+25点。2枚だけそろえると+10点。</p><p>途中で乗ってくる人の一言で、有利な話題と不利な話題が変わる。昨日と同じ話題は少し減点。</p><p>水曜からは、前についた嘘を問い詰められる。失敗やつじつまの合わない答えがあると疑われ、合格ラインが上がる。</p></details>
      ${DB.weeks ? `<details><summary>遊んだ記録</summary><ul><li><span>始めた週</span><b>${DB.weeks}</b></li><li><span>金曜まで終えた週</span><b>${DB.done}</b></li><li><span>シェアした回数</span><b>${DB.shares}</b></li><li><span>自己ベスト</span><b>${DB.best}点</b></li></ul></details>` : ''}
      <p class="note"><a href="privacy.html">プライバシーポリシー</a></p>${app && app.adPrivacyNeeded() ? '<button class="sub" id="adprivacy">広告のプライバシー設定</button>' : ''}`,
      { start: fresh, resume, daily, adprivacy: () => app.adPrivacy() });
  }

  // Androidの戻るボタン。true ならアプリを閉じない
  window.onAppBack = () => { if (!S) return false; title(); return true; };

  mute(); title();
}
