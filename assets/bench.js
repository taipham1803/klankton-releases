// The workbench: every robot of the game, put together from its parts. And the band: five machines that keep one beat.
const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)];
let ear, loud = true;
const clips = {};
const clip = n => clips[n] ??= fetch(`assets/sound/${n}.mp3`).then(r => r.arrayBuffer()).then(b => ear.decodeAudioData(b));
const wake = () => { ear ??= new (window.AudioContext || window.webkitAudioContext)(); if (ear.state === 'suspended') ear.resume(); return ear };
const play = async (n, v = .6) => { if (!loud) return; wake(); try { const s = ear.createBufferSource(), g = ear.createGain(); s.buffer = await clip(n); g.gain.value = v; s.connect(g).connect(ear.destination); s.start() } catch {} };

fetch('assets/kit/kit.json').then(r => r.json()).then(kit => {
  const slots = ['head', 'body', 'arms', 'legs'], many = { head: 6, body: 5, arms: 6, legs: 5 };
  const now = { head: 2, body: 2, arms: 5, legs: 2 }, bot = $('.bot'), all = $('.all'), top = $('.top'), tag = $('.tag'), cos = Math.cos(Math.PI / 9);
  let paint = 0, found = new Set();
  try { found = new Set(JSON.parse(localStorage.quirks || '[]')) } catch {}
  const src = (n, c = paint) => `assets/kit/${n}_${c}.webp`;
  const quirk = () => { const q = kit.mixes[(now.head * 150 + now.body * 30 + now.arms * 5 + now.legs)]; return q === '.' ? -1 : q.charCodeAt(0) - 97 };
  const put = (box, n, x, y) => {
    const a = kit.art[n], i = box.firstElementChild || box.appendChild(new Image());
    i.alt = ''; i.draggable = false; i.src = src(n); box.hidden = false;
    box.style.cssText = `left:calc(var(--u)*${x});bottom:calc(var(--u)*${y})`;
    i.style.cssText = `width:calc(var(--u)*${a[0]});left:calc(var(--u)*${-a[2]});top:calc(var(--u)*${-a[3]})`;
  };
  const draw = () => {
    const hip = kit.hip[now.legs], neck = kit.neck[now.body], [w, sh] = kit.arm[now.body], tray = now.arms === 2;
    put($('.legs'), `legs${now.legs}`, 0, hip); put($('.body'), `body${now.body}`, 0, 0); put($('.head-part'), `head${now.head}`, 0, neck);
    top.style.bottom = `calc(var(--u)*${hip})`;
    if (tray) { $('.l').hidden = true; put($('.r'), 'arms2', 0, sh) } else { put($('.l'), `arms${now.arms}l`, -w * cos, sh); put($('.r'), `arms${now.arms}r`, w * cos, sh) }
    $$('.puff').forEach((p, i) => p.style.cssText = `left:calc(var(--u)*${i ? -.2 : .1});bottom:calc(var(--u)*${neck + .16})`);
    slots.forEach(s => $(`[data-name=${s}]`).textContent = kit[s][now[s]][0]);
    const q = quirk();
    bot.className = 'bot ' + (q >= 0 ? 'q-' + String.fromCharCode(97 + q) : now.legs === 2 ? 'q-spring' : '');
    tag.classList.toggle('quirk', q >= 0);
    tag.innerHTML = q >= 0 ? `<b>${kit.quirks[q][0]}</b><span>${kit.quirks[q][1]} ${kit.quirks[q][2]}</span>` : `<b>No quirk</b><span>${['Perfectly sensible. A little dull.', 'Nobody has noticed anything odd yet.', 'Works fine. Try something stranger.'][(now.head + now.arms + now.legs) % 3]}</span>`;
    if (q >= 0 && !found.has(q)) { found.add(q); try { localStorage.quirks = JSON.stringify([...found]) } catch {} setTimeout(() => play('quirk', .5), 260) }
    $('.found span').textContent = found.size === 12 ? 'All 12 quirks found. You should run a factory.' : `Quirks found: ${found.size} of 12`;
    $$('.found i').forEach((e, i) => e.classList.toggle('on', found.has(i)));
  };
  const again = (e, c) => { e.classList.remove(c); void e.offsetWidth; e.classList.add(c) };
  const swap = (list, sound) => {
    draw();
    for (const s of list) for (const e of s === 'arms' ? [$('.l'), $('.r')] : [$(s === 'head' ? '.head-part' : '.' + s)]) again(e.firstElementChild || e, 'drop');
    again($('.squash'), 'push'); play(sound);
  };
  $$('.row button').forEach(b => b.onclick = () => { const s = b.dataset.slot; now[s] = (now[s] + +b.dataset.by + many[s]) % many[s]; swap([s], 'snap_' + s) });
  $$('.paints button').forEach((b, i) => b.onclick = () => { paint = i; $$('.paints button').forEach((e, k) => e.setAttribute('aria-pressed', k === i)); draw(); again($('.squash'), 'push'); play('spray', .5) });
  const dice = () => {
    const odd = [...kit.mixes].flatMap((q, i) => q !== '.' && !found.has(q.charCodeAt(0) - 97) ? [i] : []);
    // Half of the time something that has not been seen yet.
    const i = odd.length && Math.random() < .5 ? odd[Math.random() * odd.length | 0] : Math.random() * 900 | 0;
    Object.assign(now, { head: i / 150 | 0, body: (i / 30 | 0) % 5, arms: (i / 5 | 0) % 6, legs: i % 5 }); swap(slots, 'dice');
  };
  $('.big').onclick = dice; $('.stage').onclick = e => { if (!e.target.closest('.sound')) dice() };
  $('.sound').onclick = e => { loud = !loud; $('.sound').setAttribute('aria-pressed', loud); e.stopPropagation() };
  draw();
  // The other parts in this colour, so that nothing flickers.
  setTimeout(() => Object.keys(kit.art).forEach(n => new Image().src = src(n)), 900);
});

// One clock for all five. A loop is 32 beats at 104 a minute.
const LONG = 32 * 60 / 104, on = {};
let began = 0;
$$('.pad').forEach(p => p.onclick = async () => {
  const n = p.dataset.loop; wake();
  if (on[n]) { const { s, g } = on[n]; delete on[n]; p.setAttribute('aria-pressed', false); g.gain.setTargetAtTime(0, ear.currentTime, .04); s.stop(ear.currentTime + .4); return }
  if (!Object.keys(on).length) began = ear.currentTime + .05;
  const g = ear.createGain(), s = ear.createBufferSource(); on[n] = { s, g }; p.setAttribute('aria-pressed', true);
  try {
    s.buffer = await clip(n); s.loop = true; s.loopStart = .06; s.loopEnd = .06 + LONG;
    g.gain.value = 0; g.gain.setTargetAtTime(.8, ear.currentTime, .03); s.connect(g).connect(ear.destination);
    const t = Math.max(ear.currentTime + .02, began); s.start(t, .06 + (t - began) % LONG);
  } catch { delete on[n]; p.setAttribute('aria-pressed', false) }
});
document.addEventListener('visibilitychange', () => { if (ear) document.hidden ? ear.suspend() : ear.resume() });
$('#film')?.addEventListener('play', () => $$('.pad[aria-pressed=true]').forEach(p => p.click()));
