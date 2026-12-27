// 登場人物の絵。すべてこのゲームのために描いたSVG。
const Art = (() => {
  const el = i => document.getElementById(i);
  const INK = '#3b1021';
  const g = (w, s) => `<g stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round">${s}</g>`;

  function me(mood) {
    const m = mood > 0 ? 'M103 233q10 12 20 0' : mood < 0 ? 'M103 242q10-12 20 0' : 'M105 238q8-7 16 0';
    el('me').innerHTML = g(4, `<ellipse cx="112" cy="352" rx="55" ry="9" fill="#5d101c" stroke="none"/><path d="M66 350V285q0-32 46-32t46 32v65Z" fill="#0b6f73"/><path d="M132 258q26 4 26 27v65h-20Z" fill="#074f55" stroke="none"/><path d="M100 254l12 17 12-17Z" fill="#fff"/><path d="M112 270l-7 34 7 9 7-9Z" fill="#d93a2b"/><circle cx="112" cy="218" r="36" fill="#ffd2a8"/><path d="M75 217q-4-45 38-43 41 0 36 43-10-19-26-22l-6 9-9-10q-20 3-33 23Z" fill="#5a2b18"/><path d="M84 180l-9-13 16 5 3-13 11 13" fill="#5a2b18"/><circle cx="102" cy="220" r="3"/><circle cx="125" cy="220" r="3"/><path d="${m}" fill="none"/>${mood > 0 ? '' : '<path d="M148 192q12 15 2 20-11-3-2-20Z" fill="#7fd4e6" stroke-width="2.5"/>'}`);
  }

  const LOOK = {
    oni: { hair: 'M224 160q46-42 92 0l-6 22q-40-22-80 0Z', hc: '#33201c', brow: 1 },
    toki: { hair: 'M226 178q-6-42 44-46 50 4 44 46l-12-20h-64Z', hc: '#33201c', glass: 1 },
    hana: { hair: 'M218 205q-24-78 52-80 76 2 52 80-6-34-30-44-40 14-74 44Z', hc: '#7b4bb0' },
    hoshi: { hair: 'M222 178l-8-32 22 8 6-30 26 20 24-22 8 28 26-6-8 36q-46-34-96-2Z', hc: '#e8e2ee', glass: 1 },
    maru: { hair: 'M262 134q8-18 20-4l-6 8Z', hc: '#33201c', wide: 1 },
  };
  function boss(b, mood) {
    const k = LOOK[b.id], w = k.wide ? 14 : 0;
    const m = mood > 0 ? 'M252 232q18 22 36 0Z' : mood < 0 ? 'M254 243q16-17 32 0' : 'M256 236h28';
    el('boss').innerHTML = g(4, `<ellipse cx="270" cy="354" rx="${74 + w}" ry="10" fill="#5d101c" stroke="none"/><path d="M${206 - w} 352V292q0-36 ${64 + w}-36t${64 + w} 36v60Z" fill="${b.c}"/><path d="M252 256l18 26 18-26Z" fill="#fff"/><path d="M270 280l-9 40 9 11 9-11Z" fill="#f4b92f"/><ellipse cx="270" cy="200" rx="${46 + w}" ry="50" fill="#f5b98a"/><path d="${k.hair}" fill="${k.hc}"/><path d="${mood < 0 || (k.brow && mood <= 0) ? 'M240 180l20 8M300 180l-20 8' : 'M242 184h18M280 184h18'}"/><circle cx="252" cy="201" r="4"/><circle cx="288" cy="201" r="4"/>${k.glass ? '<g fill="none"><circle cx="252" cy="201" r="14"/><circle cx="288" cy="201" r="14"/><path d="M266 201h8"/></g>' : ''}<path d="M270 206l-6 13h9" fill="none"/><path d="${m}" fill="${mood > 0 ? '#8f1f2d' : 'none'}"/>`);
  }

  const face = (x, y, c, hair, hc, body) => `<path d="M${x - 32} 312v-50q0-22 32-22t32 22v50Z" fill="${body}"/><circle cx="${x}" cy="${y}" r="27" fill="${c}"/><path d="${hair}" fill="${hc}"/><circle cx="${x - 8}" cy="${y + 3}" r="2"/><circle cx="${x + 9}" cy="${y + 3}" r="2"/><path d="M${x - 6} ${y + 14}h13"/>`;
  const GUEST = {
    // 同僚と総務
    good: face(192, 208, '#ffd2a8', 'M165 208q-2-34 27-34t27 34q-14-18-27-18t-27 18Z', '#24485c', '#e9e1f3'),
    bad: face(192, 208, '#f3c39c', 'M164 214q-6-42 28-42t28 42l-7 0q-2-22-21-24-19 2-21 24Z', '#3a2330', '#6b7480') + '<g fill="none"><rect x="175" y="204" width="15" height="11" rx="3"/><rect x="194" y="204" width="15" height="11" rx="3"/></g>',
    // 嘘に登場した「本人」
    a: '<path d="M158 312v-44q0-24 34-24t34 24v44Z" fill="#d98a3d"/><path d="M163 200l2-30 20 14h14l20-14 2 30q4 36-29 38-33-2-29-38Z" fill="#d98a3d"/><path d="M176 216q16-14 32 0-2 20-16 20t-16-20Z" fill="#fff4e0"/><circle cx="180" cy="202" r="3"/><circle cx="204" cy="202" r="3"/><path d="M187 214h10l-5 6ZM192 220v6"/><path d="M165 246h54" stroke="#d93a2b" stroke-width="8"/>',
    t: face(192, 210, '#ffd2a8', 'M163 200v-20q29-18 58 0v20q-29-8-58 0Z', '#24306b', '#24306b') + '<path d="M163 198q29-8 58 0" stroke="#f4b92f" stroke-width="6"/><circle cx="192" cy="182" r="5" fill="#f4b92f"/>',
    f: '<circle cx="192" cy="172" r="12" fill="#d9d4dc"/>' + face(192, 208, '#ffd9b8', 'M164 210q-3-36 28-36t28 36q-14-18-28-18t-28 18Z', '#d9d4dc', '#a35b86') + '<g fill="none"><circle cx="184" cy="211" r="7"/><circle cx="201" cy="211" r="7"/></g>',
    s: '<path d="M166 312q-2-60 26-68 28 8 26 68Z" fill="#8fd07a"/><path d="M192 168q40 0 36 32-8 38-36 40-28-2-36-40-4-32 36-32Z" fill="#8fd07a"/><ellipse cx="177" cy="206" rx="9" ry="13"/><ellipse cx="207" cy="206" rx="9" ry="13"/><path d="M186 230h12M192 168v-18" fill="none"/><circle cx="192" cy="147" r="5" fill="#f4b92f"/>',
    e: face(192, 210, '#ffd2a8', 'M167 194q-14-26 12-28 13-14 28 0 24 2 12 28Z', '#fff', '#fff') + '<path d="M166 194h52" stroke="#d93a2b" stroke-width="7"/><path d="M160 272h64q-4 28-32 28t-32-28Z" fill="#d93a2b"/>',
  };
  const guest = k => { el('guest').innerHTML = g(3.5, GUEST[k]); };
  function crowd() {
    const p = [[84, '#6b7480', '#33201c'], [150, '#a35b86', '#5a2b18'], [232, '#55683a', '#24485c'], [312, '#4a4fa3', '#33201c']];
    el('crowd').innerHTML = g(3, p.map(([x, c, h]) => `<path d="M${x - 34} 330v-70q0-24 34-24t34 24v70Z" fill="${c}"/><circle cx="${x}" cy="200" r="27" fill="#eebd92"/><path d="M${x - 28} 204q-2-34 28-34t28 34q-14-18-28-18t-28 18Z" fill="${h}"/><path d="M${x - 12} 204h6M${x + 6} 204h6"/>`).join(''));
  }
  return { me, boss, guest, crowd };
})();
