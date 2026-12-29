// One persistent canvas, 1000 x 1200 logical units, so drawings look the same on every phone.
export function createPad(send) {
  const canvas = document.createElement('canvas');
  canvas.width = 1000; canvas.height = 1200;
  canvas.setAttribute('aria-label', 'Drawing area');
  const g = canvas.getContext('2d');
  let strokes = [], turn = 0, enabled = false, pen = { color: '#1E1147', width: 8 }, line = null, pending = [], timer = null, seq = 0;

  function paint(color, width, pts, from) {
    g.strokeStyle = g.fillStyle = color; g.lineWidth = width; g.lineCap = g.lineJoin = 'round';
    const all = from ? [from, ...pts] : pts;
    if (all.length === 1) { g.beginPath(); g.arc(all[0][0], all[0][1], width / 2, 0, 7); g.fill(); return; }
    g.beginPath(); g.moveTo(...all[0]);
    for (let i = 1; i < all.length; i++) g.lineTo(...all[i]);
    g.stroke();
  }
  function redraw() {
    g.clearRect(0, 0, 1000, 1200);
    for (const s of strokes) paint(s.color, s.width, s.pts);
  }
  function add(m) {
    let s = strokes.at(-1);
    const from = s?.id === m.id ? s.pts.at(-1) : null;
    if (s?.id !== m.id) strokes.push((s = { id: m.id, color: m.color, width: m.width, pts: [] }));
    paint(m.color, m.width, m.pts, from);
    s.pts.push(...m.pts);
  }
  function flush() {
    clearTimeout(timer); timer = null;
    if (line && pending.length) send({ t: 'stroke', turn, id: line.id, color: line.color, width: line.width, pts: pending });
    pending = [];
  }
  const point = (e) => {
    const r = canvas.getBoundingClientRect();
    return [Math.round(((e.clientX - r.left) / r.width) * 1000), Math.round(((e.clientY - r.top) / r.height) * 1200)];
  };
  function push(p) {
    add({ id: line.id, color: line.color, width: line.width, pts: [p] });
    pending.push(p);
    if (!timer) timer = setTimeout(flush, 60);
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (!enabled || !e.isPrimary) return;
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    line = { id: (Date.now() % 1e8) * 10 + (seq++ % 10), ...pen };
    push(point(e));
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!line || !e.isPrimary) return;
    for (const ev of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) push(point(ev));
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, () => { flush(); line = null; });

  return {
    el: canvas,
    setPen(p) { pen = { ...pen, ...p }; },
    get pen() { return pen; },
    enable(on) { enabled = on; if (!on) { flush(); line = null; } },
    reset(n, list) { turn = n; strokes = list.map((s) => ({ ...s, pts: [...s.pts] })); redraw(); },
    remote(m) { if (m.turn === turn) add(m); },
    undo() { flush(); send({ t: 'undo', turn }); },
    clear() { flush(); send({ t: 'clear', turn }); },
  };
}
