/* ---- The rooms of the journey, and how the reader moves in them. Three rooms, one way of moving. "Pyramiden": the reader is inside it, on the floor of the node, and every
   point on the walls is a row of the choice. "Rommene": each node is a room with a door for each type. "Stjernene": each row is a star, and the ties are drawn. ---- */
const RSTYLE = [
    ["pyr", "Pyramiden"],
    ["rom", "Rommene"],
    ["sky", "Stjernene"],
  ],
  RCOL = {
    law: "#56c8ff",
    par: "#56c8ff",
    bill: "#9fb6ff",
    reg: "#b39cf0",
    guide: "#6fd39a",
    err: "#ff8a80",
    svc: "#ff9a62",
    form: "#e3b34c",
    sol: "#ff8fc4",
    kom: "#4fe0d0",
    dep: "#dfe7f5",
    mon: "#ffd24a",
  },
  FCOL = ["#56c8ff", "#b39cf0", "#6fd39a", "#ff9a62", "#4fe0d0", "#ffd24a"],
  R0 = () => $("reise"),
  isReise = () => A?.views[S.view]?.[1] === "reise";
/* v: where the reader is. id null is the whole choice, seen from outside. */
const RV = {
  style: "pyr",
  id: null,
  lev: 0,
  on: new Set(RTK),
  trail: [],
  page: 0,
  nb: [],
  all: [],
  key: "",
  tick: 0,
  yaw: 0,
  pitch: 0,
  lx: 0,
  ly: 0,
  fl: 5,
  fly: null,
  z: 0,
  grow: 1,
  acc: 0,
};
let rraf = 0,
  rg = null,
  rW = 0,
  rH = 0,
  rdots = null;
/* A number between 0 and 1 that is the same each time for the same row */
const hsh = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const FIGURE = 25000, // so many people is one of the figures in the pyramid
  COIN = 10, // and so many billion kroner one of the coins
  PB = 34, // half of the pyramid's base
  PH = 40, // its height
  hwOf = (y) => PB * (1 - y / PH) + 0.6,
  flY = (f) => [30, 23.5, 17.5, 11, 5.5, 0][f]; // the height of each floor
/* The points on the walls: one for each row of the choice, on the floor of its type */
function dotsOf() {
  const key = A.id + "|" + vis.length + "|" + (vis[0]?.id || "") + "|" + (vis.at(-1)?.id || "");
  if (rdots?.key === key) return rdots;
  if (!RG) return { P: [], Q: [], n: FLOOR.map(() => 0), folk: 0, coins: 0 };
  const F = FLOOR.map(() => []);
  for (const r of vis) {
    const id = nodeId(r);
    if (id) F[RT[nodeT(id)][2]].push(nodeT(id));
  }
  const P = [];
  F.forEach((L, f) => {
    const y0 = flY(f) + 1.5,
      y1 = (f ? flY(f - 1) : 37.5) - 0.7,
      n = L.length;
    if (!n) return;
    const len = (y) => 8 * hwOf(y),
      area = ((len(y0) + len(y1)) / 2) * (y1 - y0),
      st = Math.min(2.2, Math.sqrt(area / n)),
      rows = Math.max(1, Math.floor((y1 - y0) / st)),
      tot = Array.from({ length: rows }, (_, i) => len(y0 + ((i + 0.5) * (y1 - y0)) / rows)).reduce((a, b) => a + b, 0);
    let k = 0;
    for (let i = 0; i < rows; i++) {
      const y = y0 + ((i + 0.5) * (y1 - y0)) / rows,
        m = i === rows - 1 ? n - k : Math.round((n * len(y)) / tot),
        h = hwOf(y) - 0.15;
      for (let j = 0; j < m && k < n; j++, k++) {
        const u = ((j + 0.5) / m) * 4,
          s = Math.floor(u),
          a = (u - s) * 2 * h - h,
          [x, z] = s === 0 ? [a, h] : s === 1 ? [h, -a] : s === 2 ? [-a, -h] : [-h, a];
        P.push([x, y, z, L[k]]);
      }
    }
  });
  // The same rows as stars: a disc for each type, wound round the same middle
  const Q = P.map(([, , , t], i) => {
    const f = RT[t][2],
      a = hsh(i) * 6.283,
      r = 10 + 46 * Math.sqrt(hsh(i + 0.3)),
      w = a + r * 0.05;
    return [Math.cos(w) * r, (2.5 - f) * 7 + (hsh(i + 0.7) - 0.5) * 9 * (1 - r / 70), Math.sin(w) * r, t];
  });
  const people = KS.rows.reduce((n, r) => n + (r.level === "k" ? r.people : 0), 0),
    out2 = RG
      ? [...RG.post0.values()].filter((r) => r.side === "out").reduce((n, r) => n + (r.a.filter((x) => x != null).at(-1) || 0), 0)
      : 0;
  return (rdots = { key, P, Q, n: F.map((L) => L.length), folk: Math.round(people / FIGURE), coins: Math.round(out2 / COIN) });
}
/* ---- The camera. The eye looks along z. A point behind it is not drawn, and a line is cut where it passes the eye. ---- */
const cam3 = { x: 0, y: 0, z: 0, a: 0, b: 0, f: 600 };
function eye(x, y, z) {
  const dx = x - cam3.x,
    dy = y - cam3.y,
    dz = z - cam3.z,
    ca = Math.cos(cam3.a),
    sa = Math.sin(cam3.a),
    X = dx * ca - dz * sa,
    Z = dx * sa + dz * ca,
    cb = Math.cos(cam3.b),
    sb = Math.sin(cam3.b);
  return [X, dy * cb - Z * sb, dy * sb + Z * cb];
}
const px3 = ([x, y, z]) => [rW / 2 + (x / z) * cam3.f, rH * 0.5 - (y / z) * cam3.f],
  NEAR = 0.35;
function poly3(P, fill, stroke, w) {
  const E2 = P.map((p) => eye(...p)),
    O = [];
  for (let i = 0; i < E2.length; i++) {
    const a = E2[i],
      b = E2[(i + 1) % E2.length];
    if (a[2] > NEAR) O.push(px3(a));
    if (a[2] > NEAR !== b[2] > NEAR) {
      const t = (NEAR - a[2]) / (b[2] - a[2]);
      O.push(px3([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR]));
    }
  }
  if (O.length < 2) return;
  rg.beginPath();
  O.forEach((p, i) => (i ? rg.lineTo(...p) : rg.moveTo(...p)));
  if (fill) {
    rg.closePath();
    rg.fillStyle = fill;
    rg.fill();
  }
  if (stroke) {
    if (P.length > 2) rg.closePath();
    rg.strokeStyle = stroke;
    rg.lineWidth = w || 1;
    rg.stroke();
  }
}
const r_rgba = (h, a) => "rgba(" + [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(",") + "," + a + ")",
  r_ring = (y, h) => [
    [-h, y, h],
    [h, y, h],
    [h, y, -h],
    [-h, y, -h],
  ];
const RSPR = new Map();
function rspr(t, s) {
  s = Math.max(6, Math.round(s / 2) * 2);
  const k = t + s;
  if (!RSPR.has(k)) {
    const c = document.createElement("canvas"),
      d = devicePixelRatio || 1;
    c.width = c.height = Math.ceil(s * d);
    const q = c.getContext("2d");
    q.scale(d, d);
    if (t === "mon") {
      const m = s / 2,
        f = q.createRadialGradient(m * 0.7, m * 0.6, 0, m, m, m);
      f.addColorStop(0, "#fff6c8");
      f.addColorStop(0.45, "#ffd24a");
      f.addColorStop(1, "#b97b0c");
      q.fillStyle = f;
      q.beginPath();
      q.arc(m, m, m - 0.5, 0, 7);
      q.fill();
      if (s > 13) {
        q.fillStyle = "#7a4e04";
        q.font = "700 " + s * 0.4 + "px Arial,Helvetica,sans-serif";
        q.textAlign = "center";
        q.fillText("kr", m, m + s * 0.14);
      }
    } else if (t === "one") {
      q.fillStyle = "#bff5ee";
      q.beginPath();
      q.arc(s / 2, s * 0.2, s * 0.15, 0, 7);
      q.fill();
      q.beginPath();
      q.roundRect(s * 0.28, s * 0.38, s * 0.44, s * 0.6, s * 0.16);
      q.fill();
    } else {
      q.fillStyle = RCOL[t];
      q.font = "700 " + s + "px Arial,Helvetica,sans-serif";
      q.textAlign = "center";
      q.fillText("§", s / 2, s * 0.8);
    }
    if (RSPR.size > 400) RSPR.clear();
    RSPR.set(k, c);
  }
  return RSPR.get(k);
}
function sprite3(t, x, y, z, size) {
  const e = eye(x, y, z);
  if (e[2] < 1) return;
  const [a, b] = px3(e),
    s = (size / e[2]) * cam3.f;
  if (a < -s || a > rW + s || b < -s || b > rH + s || s > 260) return;
  if (s < 5) {
    rg.fillStyle = t === "mon" ? "#ffd24a" : t === "one" ? "#bff5ee" : RCOL[t];
    rg.fillRect(a - s / 4, b - s, Math.max(1, s / 2), Math.max(1, s));
  } else rg.drawImage(rspr(t, s), a - s / 2, b - s, s, s);
}
/* The rows as points. Near ones that are laws or regulations are written as a paragraph sign. */
function points(P, a0, big) {
  const par = new Set(["law", "reg", "par"]);
  for (const t of RTK) {
    rg.fillStyle = RCOL[t];
    for (const p of P) {
      if (p[3] !== t) continue;
      const e = eye(p[0], p[1], p[2]);
      if (e[2] < 1.2) continue;
      const x = rW / 2 + (e[0] / e[2]) * cam3.f,
        y = rH * 0.5 - (e[1] / e[2]) * cam3.f;
      if (x < -12 || x > rW + 12 || y < -12 || y > rH + 12) continue;
      const s = Math.min(24, (big / e[2]) * cam3.f);
      rg.globalAlpha = Math.min(1, a0 * (0.35 + 14 / e[2]));
      if (s > 7 && par.has(t)) rg.drawImage(rspr(t, Math.min(40, s * 1.6)), x - s * 0.8, y - s * 0.8, s * 1.6, s * 1.6);
      else {
        const q = Math.max(1.1, Math.min(6, s * 0.6));
        rg.fillRect(x - q / 2, y - q / 2, q, q);
      }
    }
  }
  rg.globalAlpha = 1;
}
function drawPyr() {
  const D = dotsOf(),
    out2 = RV.z < 0.999 ? 1 - RV.z : 0,
    y = RV.y3;
  // The eye goes from far outside to the middle of its own floor
  const e = out2 * out2 * (3 - 2 * out2);
  cam3.y = (y + 2.2) * (1 - e) + 17 * e;
  const back = 96 * e + (1 - e) * hwOf(y) * 0.42;
  cam3.a = RV.yaw + RV.lx * (0.2 + 0.1 * e);
  cam3.b = RV.pitch + RV.ly * 0.12 - (1 - e) * 0.02 - e * 0.05;
  cam3.x = -Math.sin(cam3.a) * back + RV.dx * Math.cos(cam3.a);
  cam3.z = -Math.cos(cam3.a) * back + RV.dz * Math.cos(cam3.a);
  cam3.f = Math.min(rW * 0.62, rH * 1.05) * (1 + e * 0.35);
  // The walls: courses of stone, brighter where a floor begins
  for (let h = 1; h < PH - 1; h += 1.5) poly3(r_ring(h, hwOf(h)), null, "rgba(140,190,240,.09)", 1);
  FLOOR.forEach((_, f) => {
    const h = flY(f),
      b = hwOf(h),
      w = f === 5 ? b : 2.6;
    const Q = r_ring(h, b),
      I = r_ring(h, b - w);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      poly3([Q[i], Q[j], I[j], I[i]], r_rgba(FCOL[f], D.n[f] ? 0.13 : 0.04));
    }
    poly3(Q, null, r_rgba(FCOL[f], D.n[f] ? 0.75 : 0.2), 1.6);
    if (w < b) poly3(I, null, r_rgba(FCOL[f], D.n[f] ? 0.4 : 0.12), 1);
  });
  for (const [a, b] of [
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ])
    poly3(
      [
        [a * PB, 0, b * PB],
        [0, PH, 0],
      ],
      null,
      "rgba(170,215,255,.4)",
      1.4,
    );
  // Light from the top
  const top = eye(0, PH - 1, 0);
  if (top[2] > NEAR) {
    const [a, b] = px3(top),
      r = Math.min(900, (22 / top[2]) * cam3.f),
      q = rg.createRadialGradient(a, b, 0, a, b, r);
    q.addColorStop(0, "rgba(210,240,255,.55)");
    q.addColorStop(0.25, "rgba(120,200,255,.16)");
    q.addColorStop(1, "rgba(120,200,255,0)");
    rg.fillStyle = q;
    rg.fillRect(0, 0, rW, rH);
  }
  points(D.P, 0.34 + 0.5 * e, 0.42);
  // The people stand on their floor, and the coins lie at the bottom
  const seen = [];
  const hb = hwOf(flY(4)) - 1.3;
  for (let i = 0; i < D.folk; i++) {
    const u = ((i + 0.5) / D.folk) * 4,
      s = Math.floor(u),
      a = (u - s) * 2 * hb - hb,
      j = (hsh(i) - 0.5) * 1.4,
      [x, z] = s === 0 ? [a, hb + j] : s === 1 ? [hb + j, -a] : s === 2 ? [-a, -hb + j] : [-hb + j, a];
    seen.push(["one", x, flY(4), z, 1.7]);
  }
  for (let i = 0; i < D.coins; i++) {
    const a = i * 2.39996,
      r = 0.8 * Math.sqrt(i) * 1.25;
    seen.push(["mon", Math.cos(a) * r, 0.1 + Math.max(0, 2.2 - r * 0.16) * hsh(i), Math.sin(a) * r, 1.15]);
  }
  seen.sort((p, q) => eye(q[1], q[2], q[3])[2] - eye(p[1], p[2], p[3])[2]);
  for (const s of seen) sprite3(...s);
}
/* What stands in the room of a node: people for one that counts people, coins for money, and a sign for each paragraph of a law. One figure is a round number of them. */
function crowd() {
  const id = RV.id;
  if (!id || !RG) return null;
  const n = +id.slice(1),
    round = (v, max) =>
      [1, 2, 5]
        .flatMap((k) => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((e) => k * 10 ** e))
        .sort((a, b) => a - b)
        .find((u) => v / u <= max),
    mk = (t, v, w, max = 90) => {
      const u = round(v, max);
      return {
        t,
        n: Math.max(1, Math.round(v / u)),
        w: "Hver " + (t === "mon" ? "mynt" : t === "one" ? "figur" : "§") + " er " + (u === 1 ? "" : nf(u) + " ") + w,
      };
    };
  if (id[0] === "k") return mk("one", KS.rows.find((r) => r.id === id).people, "innbyggere");
  if (id[0] === "s") {
    const i = surf("tjenester").rows[n].base.find((x) => KOM.use[x]);
    return i == null ? null : mk("one", KOM.use[i][1], KOM.use[i][3]);
  }
  if (id[0] === "m") return RG.dep0[n].fte ? mk("one", RG.dep0[n].fte, "årsverk") : null;
  if (id[0] === "b") return mk("mon", RG.dep0[n].m.w / 1e9, "mrd. kr", 120);
  if (id[0] === "o")
    return mk(
      "mon",
      RG.post0
        .get(id.slice(1))
        .a.filter((x) => x != null)
        .at(-1) || 1,
      "mrd. kr",
      120,
    );
  if (id[0] === "d" && RDOC.get(n))
    return {
      t: DT[DATA.docs[n][1]],
      n: Math.min(400, RDOC.get(n).s.length),
      w: "Hver § er en paragraf" + (RDOC.get(n).s.length > 400 ? ". Bare de første 400 står her" : ""),
    };
  return null;
}
const RMW = 6.5,
  RMH = 7.4,
  RML = 26;
function drawRom() {
  const e = 1 - Math.min(1, RV.z),
    c = RCOL[RV.id ? nodeT(RV.id) : "dep"];
  cam3.f = Math.min(rW * 0.52, rH * 0.95);
  cam3.a = (RV.yaw - (RV.yawT || 0)) * 0.5 + RV.lx * 0.035;
  cam3.b = RV.ly * 0.02;
  cam3.x = RV.dx * 0.6;
  cam3.y = 3.2;
  cam3.z = RV.dz * 0.9 - e * 14;
  const w = RMW,
    h = RMH,
    l = RML,
    q = (P, a, s) => poly3(P, a, s, 1);
  const g3 = rg.createRadialGradient(rW / 2, rH * 0.46, 20, rW / 2, rH * 0.46, Math.max(rW, rH) * 0.7);
  g3.addColorStop(0, r_rgba(c, 0.3));
  g3.addColorStop(1, r_rgba(c, 0.02));
  rg.fillStyle = g3;
  rg.fillRect(0, 0, rW, rH);
  // Floor, ceiling, walls
  q(
    [
      [-w, 0, -20],
      [w, 0, -20],
      [w, 0, l],
      [-w, 0, l],
    ],
    "rgba(14,34,66,.75)",
  );
  for (let x = -w; x <= w + 0.1; x += w / 5)
    poly3(
      [
        [x, 0, -20],
        [x, 0, l],
      ],
      null,
      r_rgba(c, 0.22),
      1,
    );
  for (let z = -20; z <= l; z += 2.2)
    poly3(
      [
        [-w, 0, z],
        [w, 0, z],
      ],
      null,
      r_rgba(c, 0.22),
      1,
    );
  q(
    [
      [-w, 0, l],
      [w, 0, l],
      [w, h, l],
      [-w, h, l],
    ],
    r_rgba(c, 0.1),
    r_rgba(c, 0.6),
  );
  for (const s of [-1, 1]) {
    q(
      [
        [s * w, 0, -20],
        [s * w, 0, l],
        [s * w, h, l],
        [s * w, h, -20],
      ],
      "rgba(20,46,84,.6)",
      r_rgba(c, 0.35),
    );
    for (let y = 1.2; y < h; y += 1.2)
      poly3(
        [
          [s * w, y, -20],
          [s * w, y, l],
        ],
        null,
        "rgba(140,190,240,.06)",
        1,
      );
  }
  poly3(
    [
      [-w, h, -20],
      [-w, h, l],
      [w, h, l],
      [w, h, -20],
    ],
    "rgba(6,16,34,.7)",
  );
  for (let z = 0; z <= l; z += 5.2)
    poly3(
      [
        [-w, h, z],
        [w, h, z],
      ],
      null,
      r_rgba(c, 0.3),
      2,
    );
  // The doors
  for (const d of RV.doors || []) {
    const C2 = RCOL[d.t],
      P = (y0, y1, g0 = 0) => [
        [d.s * (w - 0.05), y0, d.z0 - g0],
        [d.s * (w - 0.05), y0, d.z1 + g0],
        [d.s * (w - 0.05), y1, d.z1 + g0],
        [d.s * (w - 0.05), y1, d.z0 - g0],
      ];
    poly3(P(0, 6.3, 0.25), r_rgba(C2, 0.1));
    poly3(P(0, 6), r_rgba(C2, 0.22), r_rgba(C2, 0.95), 2);
    poly3(
      [
        [d.s * w, 0.02, d.z0],
        [d.s * w, 0.02, d.z1],
        [d.s * (w - 3.4), 0.02, d.z1 + 0.7],
        [d.s * (w - 3.4), 0.02, d.z0 - 0.7],
      ],
      r_rgba(C2, 0.14),
    );
  }
  const K = RV.crowd;
  if (K && e < 0.5) {
    const L = [];
    if (K.t === "law" || K.t === "reg" || K.t === "guide") {
      const per = Math.ceil(Math.sqrt(K.n * 2.6)),
        s = Math.min(1.5, (2 * w - 2) / per);
      for (let i = 0; i < K.n; i++) {
        const r = Math.floor(i / per);
        L.push([K.t, -((per - 1) / 2) * s + (i % per) * s, h - 0.9 - r * s, l - 0.1, s * 0.82]);
      }
    } else
      for (let i = 0; i < K.n; i++) {
        const a = hsh(i + 5) * 2 - 1,
          z = 5 + hsh(i + 9) * (l - 8);
        L.push([K.t, a * (w - 3), 0, z, K.t === "mon" ? 1 : 1.9]);
      }
    L.sort((a, b) => b[3] - a[3]);
    for (const s of L) sprite3(...s);
  }
}
function drawSky() {
  const D = dotsOf(),
    e = 1 - Math.min(1, RV.z);
  cam3.f = Math.min(rW, rH) * 0.85;
  cam3.a = RV.yaw + RV.lx * 0.3 + (calm ? 0 : performance.now() / 90000);
  cam3.b = RV.pitch + RV.ly * 0.2 - 0.22 * e;
  const B2 = RV.sx || [0, 0, 0];
  cam3.x = B2[0] * (1 - e) - Math.sin(cam3.a) * 92 * e;
  cam3.y = B2[1] * (1 - e) + 26 * e;
  cam3.z = B2[2] * (1 - e) - Math.cos(cam3.a) * 92 * e;
  points(D.Q, 0.5 + 0.4 * e, 0.5);
}
/* ---- The nodes around: where on the screen each stands. The room decides the order and the side, the screen how many there is space for. ---- */
const small = () => rW < 720,
  cardW = () => (small() ? rW - 20 : Math.min([300, 340, 430, 620, 720][RV.lev], rW * [0.4, 0.4, 0.44, 0.52, 0.56][RV.lev]));
function place() {
  const L = RV.all,
    cw = cardW(),
    top = small() ? 96 : 74,
    bot = rH - (small() ? 94 : 96),
    nW = small() ? (rW - 28) / 2 : Math.min(236, (rW - cw) / 2 - 34),
    rh = 68;
  RV.nw = nW;
  RV.doors = [];
  if (!RV.id) return placeOut(top, bot, nW);
  if (small()) {
    const y0 = RV.lev > 2 ? bot - rh + 4 : top + (bot - top) * 0.5 + 22,
      rows = Math.max(1, Math.floor((bot - y0 + 6) / (rh + 4))),
      M2 = mixT(L, rows * 2, 2);
    return M2.map((x, i) => ({ ...x, sx: 10 + nW / 2 + (i % 2) * (nW + 8), sy: y0 + rh / 2 + Math.floor(i / 2) * (rh + 4), d: 6 }));
  }
  const side = (rW - cw) / 2,
    rows = Math.max(1, Math.floor((bot - top) / rh));
  if (RV.style === "rom") {
    // Doors: as many to each side as there is width for. A door further in is smaller, and holds the names there is height for.
    const f = Math.min(rW * 0.52, rH * 0.95),
      per = Math.max(1, Math.min(3, Math.floor((side - 16) / 164))),
      G3 = groupT(L),
      pages = Math.max(1, Math.ceil(G3.length / (per * 2))),
      pg = ((RV.page % pages) + pages) % pages,
      now = G3.slice(pg * per * 2, (pg + 1) * per * 2),
      O = [];
    RV.pages = pages;
    now.forEach(([t, M2], i) => {
      const s = i % 2 ? 1 : -1,
        c = Math.floor(i / 2),
        n = Math.max(1, Math.min(per, Math.ceil((now.length - (s > 0 ? 1 : 0)) / 2))),
        cell = (side - 16) / n,
        w = Math.min(320, cell),
        sx = 8 + cell * (c + 0.5),
        far = (RMW * f) / Math.max(30, rW / 2 - sx), // how far in the inner post of the door is
        y0 = Math.max(top + 34, rH / 2 - (2.7 * f) / far),
        y1 = Math.min(bot, rH / 2 + (3 * f) / far),
        dn = Math.max(1, Math.min(6, Math.floor((y1 - y0) / 66))),
        gap = Math.min(76, (y1 - y0) / dn),
        skip = (RV.tpage?.[t] || 0) * dn,
        Z = M2.slice(skip, skip + dn);
      RV.doors.push({ t, s, sx: s < 0 ? sx : rW - sx, y: Math.max(top + 4, y0 - 34), w: w - 14, all: M2.length, dn });
      Z.forEach((x, k) =>
        O.push({ ...x, sx: s < 0 ? sx : rW - sx, sy: (y0 + y1) / 2 + (k - (Z.length - 1) / 2) * gap, d: 8, bw: Math.min(250, w - 30) }),
      );
    });
    return O;
  }
  const M2 = mixT(L, rows * 2, RV.style === "pyr" ? 3 : 2);
  M2.sort((a, b) => RT[nodeT(a.id)][2] - RT[nodeT(b.id)][2] || RTK.indexOf(nodeT(a.id)) - RTK.indexOf(nodeT(b.id)));
  const lft = M2.filter((_, i) => i % 2 === 0),
    rgt = M2.filter((_, i) => i % 2);
  return [lft, rgt].flatMap((Z, s) =>
    Z.map((x, i) => {
      const n = Z.length,
        gap = Math.min(96, (bot - top) / n),
        sy = (top + bot) / 2 + (i - (n - 1) / 2) * gap,
        v = (sy - (top + bot) / 2) / ((bot - top) / 2 || 1), // −1 on top, 1 at the bottom
        room = side - nW - 18,
        inn = RV.style === "pyr" ? room * (0.5 - v * 0.45) : room * (0.2 + 0.7 * v * v + (hsh(i + s * 7) - 0.5) * 0.25);
      return {
        ...x,
        sx: s ? rW - 9 - nW / 2 - Math.max(0, inn) : 9 + nW / 2 + Math.max(0, inn),
        sy,
        d: RV.style === "sky" ? 7 + hsh(i + 3 * s) * 5 : 8 - v * 1.5,
      };
    }),
  );
}
const groupT = (L) => {
  const m = new Map();
  for (const t of RTK) m.set(t, []);
  for (const x of L) m.get(nodeT(x.id)).push(x);
  return [...m].filter(([, v]) => v.length);
};
/* So many of them, with every type there: some of each first, and then more of those that have more. The page is which part of the list one sees. */
function mixT(L, max, each) {
  const G3 = groupT(L),
    n = new Map(G3.map(([t]) => [t, 0]));
  let left = Math.min(max, L.length),
    go = true;
  for (let lim = each; left > 0 && go; lim += 2) {
    go = false;
    for (const [t, v] of G3)
      while (left > 0 && n.get(t) < Math.min(lim, v.length)) {
        n.set(t, n.get(t) + 1);
        left--;
        go = true;
      }
    if (!go && G3.some(([t, v]) => n.get(t) < v.length)) go = true;
  }
  RV.pages = Math.max(1, ...G3.map(([t, v]) => (n.get(t) ? Math.ceil(v.length / n.get(t)) : 1)));
  const pg = ((RV.page % RV.pages) + RV.pages) % RV.pages;
  return G3.flatMap(([t, v]) => {
    const k = n.get(t);
    if (!k) return [];
    const a = (pg * k) % Math.max(1, Math.ceil(v.length / k) * k);
    return v.slice(a, a + k);
  });
}
/* From outside: the heaviest nodes of each floor, beside the pyramid */
function placeOut(top, bot, nW) {
  const rows = Math.max(3, Math.floor((bot - top) / 58)),
    L = mixT(RV.all, small() ? Math.min(8, rows) : rows * 2, small() ? 1 : 2),
    F = L.sort((a, b) => RT[nodeT(a.id)][2] - RT[nodeT(b.id)][2]);
  if (small())
    return F.map((x, i) => ({
      ...x,
      sx: 10 + nW / 2 + (i % 2) * (nW + 8),
      sy: bot - 30 - (Math.ceil(F.length / 2) - 1 - Math.floor(i / 2)) * 62,
      d: 6,
    }));
  return [0, 1].flatMap((s) => {
    const Z = F.filter((_, i) => i % 2 === s);
    return Z.map((x, i) => {
      const v = (i + 0.5) / Z.length;
      return { ...x, sx: s ? rW - 12 - nW / 2 - (1 - v) * rW * 0.13 : 12 + nW / 2 + (1 - v) * rW * 0.13, sy: top + v * (bot - top), d: 8 };
    });
  });
}
/* ---- Drawing ---- */
function rdraw(now) {
  rraf = 0;
  const B = R0();
  if (!B || B.hidden || !rg) return;
  const dt = Math.min(0.05, (now - (RV.tick || now)) / 1000);
  RV.tick = now;
  const d = Math.min(2, devicePixelRatio || 1),
    q = $("rc");
  if (B.clientWidth !== rW || B.clientHeight !== rH || q.width !== Math.round(rW * d)) {
    rW = B.clientWidth;
    rH = B.clientHeight;
    q.width = Math.round(rW * d);
    q.height = Math.round(rH * d);
    around();
  }
  rg.setTransform(d, 0, 0, d, 0, 0);
  const s = rg.createLinearGradient(0, 0, 0, rH);
  s.addColorStop(0, "#0b1c38");
  s.addColorStop(1, "#050b18");
  rg.fillStyle = s;
  rg.fillRect(0, 0, rW, rH);
  // Where things are on their way to
  let moving = false;
  const to = (k, v, sp) => {
    const u = calm ? v : RV[k] + (v - RV[k]) * Math.min(1, dt * sp);
    if (Math.abs(u - v) > 0.002) moving = true;
    RV[k] = Math.abs(u - v) > 0.002 ? u : v;
  };
  to("z", RV.id ? Math.max(1, RV.lev) : 0, 3.2);
  to("y3", flY(RV.id ? RT[nodeT(RV.id)][2] : 5), 3.4);
  to("lx", RV.mx || 0, 5);
  to("ly", RV.my || 0, 5);
  to("yaw", RV.yawT || 0, 3.4);
  to("pitch", RV.pitchT || 0, 4);
  to("grow", 1, 5.5);
  to("dx", 0, 4.2);
  to("dz", 0, 3.6);
  if (RV.star) {
    RV.sx = RV.sx.map((v, i) => (calm ? RV.star[i] : v + (RV.star[i] - v) * Math.min(1, dt * 2.6)));
    if (RV.sx.some((v, i) => Math.abs(v - RV.star[i]) > 0.02)) moving = true;
  }
  if (RV.style === "rom") {
    // The camera of the room first, so that a door stands where its names do
    cam3.f = Math.min(rW * 0.52, rH * 0.95);
    cam3.a = cam3.b = cam3.x = 0;
    cam3.z = 0;
    for (const D of RV.doors) {
      const zOf = (x) => cam3.z + (RMW * cam3.f) / Math.max(30, Math.abs(x - rW / 2)),
        a = zOf(D.sx - D.w / 2),
        b = zOf(D.sx + D.w / 2);
      D.z0 = Math.min(a, b);
      D.z1 = Math.min(RML - 0.4, Math.max(a, b));
    }
  }
  RV.style === "pyr" ? drawPyr() : RV.style === "rom" ? (RV.id ? drawRom() : drawPyr()) : drawSky();
  if (RV.id) {
    const v = rg.createRadialGradient(rW / 2, rH / 2, rH * 0.2, rW / 2, rH / 2, rW * 0.62);
    v.addColorStop(0, "rgba(5,12,26,.1)");
    v.addColorStop(1, "rgba(5,12,26,.62)");
    rg.fillStyle = v;
    rg.fillRect(0, 0, rW, rH);
  }
  // The ties, from the card to each node, with a light that runs along the one that is chosen
  const hotI = RV.hot;
  RV.nb.forEach((x, i) => {
    if (!x.e || !RV.id || RV.style === "rom") return;
    const X = x.nx,
      Y = x.ny,
      side = X < rW / 2 ? -1 : 1,
      cx = small() ? X : rW / 2 + (side * RV.cw) / 2,
      cy = small() ? RV.cb : Math.max(RV.ct + 20, Math.min(RV.cb - 20, Y)),
      ex = small() ? X : X - (side * (x.bw || RV.nw)) / 2,
      c = RCOL[nodeT(x.id)],
      on = i === hotI;
    rg.globalAlpha = (on ? 1 : 0.42) * RV.grow;
    rg.strokeStyle = c;
    rg.lineWidth = on ? 2.6 : 1.2;
    rg.setLineDash(x.way ? [2, 6] : x.ki ? [7, 5] : []);
    rg.beginPath();
    rg.moveTo(cx, cy);
    const mx = (cx + ex) / 2;
    rg.bezierCurveTo(mx, cy, mx, Y, ex, small() ? Y - 26 : Y);
    rg.stroke();
    rg.setLineDash([]);
    if (!calm) {
      const t = (now / 1600 + hsh(i)) % 1,
        u = 1 - t,
        bz = (a, b2, c2, d2) => u * u * u * a + 3 * u * u * t * b2 + 3 * u * t * t * c2 + t * t * t * d2;
      rg.fillStyle = c;
      rg.beginPath();
      rg.arc(bz(cx, mx, mx, ex), bz(cy, cy, Y, small() ? Y - 26 : Y), on ? 3.6 : 2, 0, 7);
      rg.fill();
    }
    rg.globalAlpha = 1;
  });
  // The nodes hang in the room, and shift a little with the eye, the near ones most
  for (const x of RV.nb) {
    if (!x.e) continue;
    const par = 26 / x.d,
      gx = 1 - (1 - RV.grow) * 0.55;
    x.nx = rW / 2 + (x.sx - rW / 2) * gx - RV.lx * par * 9;
    x.ny = rH / 2 + (x.sy - rH / 2) * gx + RV.ly * par * 5;
    x.e.style.transform =
      "translate(" + x.nx.toFixed(1) + "px," + x.ny.toFixed(1) + "px) translate(-50%,-50%) scale(" + (0.4 + 0.6 * RV.grow).toFixed(3) + ")";
    x.e.style.opacity = RV.grow.toFixed(2);
  }
  const card = $("rcard");
  card.style.transform =
    "translate(-50%," +
    (small() ? "0" : "-50%") +
    ") translate(" +
    (-RV.lx * 7).toFixed(1) +
    "px," +
    (RV.ly * 4).toFixed(1) +
    "px) scale(" +
    ((0.55 + 0.45 * RV.grow) * (1 + RV.acc * 0.06)).toFixed(3) +
    ")";
  card.style.opacity = RV.grow.toFixed(2);
  if (moving || !calm) rwake();
}
const rwake = () => {
  if (!rraf && isReise() && !document.hidden) rraf = requestAnimationFrame(rdraw);
};
document.addEventListener("visibilitychange", () => !document.hidden && isReise() && rwake());
/* ---- What is shown: the card in front, the nodes around, the types, and the way that has been walked ---- */
function rcardNow() {
  const id = RV.id,
    c = $("rcard"),
    t = id && nodeT(id),
    my = (RV.job = (RV.job || 0) + 1);
  c.hidden = !id;
  R0().dataset.lev = RV.lev;
  R0().dataset.style = RV.style;
  if (!id) return;
  c.style.setProperty("--c", RCOL[t]);
  const head = el(
    "header",
    {},
    rsign(t, RV.lev > 2 ? 34 : 52),
    el("div", {}, el("small", {}, RT[t][0]), el("h2", { id: "rh" }, nodeN(id))),
  );
  const box = el("div", { class: "rbd", tabindex: "0" }, el("p", { class: "soft" }, "Henter …"));
  c.replaceChildren(
    head,
    box,
    el("footer", {}, el("button", { type: "button", class: "lnk", onclick: () => openWin(rspec(id)) }, "Alle detaljer")),
  );
  if (!rspec(id)) c.lastChild.remove();
  tell(id, RV.lev)
    .then((L) => {
      if (my !== RV.job) return;
      head.querySelector("h2").textContent = nodeN(id);
      box.replaceChildren(...L.filter(Boolean));
      RV.crowd = crowd();
      rsay();
      measure();
    })
    .catch(() => my === RV.job && box.replaceChildren(el("p", {}, "Dette kom ikke fram. Prøv igjen.")));
  measure();
}
const rspec = (id) => {
  const n = +id.slice(1);
  switch (id[0]) {
    case "d":
      return specOf(docRow(n));
    case "p":
      return specOf(docRow(parOf(id)[0]));
    case "s":
      return { t: "svc", k: n };
    case "f":
      return { t: "form", k: n };
    case "m":
    case "b":
      return { t: "dept", k: RG.dep0[n].dep };
    case "o":
      return { t: "money", r: RG.post0.get(id.slice(1)) };
    case "k":
      return KS.rows.find((r) => r.id === id);
    case "e":
      return { t: "feil", k: n };
    case "l":
      return RG.sol0[n];
    default:
      return RG.bill0[n];
  }
};
function measure() {
  const c = $("rcard");
  c.style.width = cardW() + "px";
  RV.cw = c.offsetWidth;
  RV.ct = small() ? c.offsetTop : c.offsetTop - c.offsetHeight / 2;
  RV.cb = RV.ct + c.offsetHeight;
  rwake();
}
/* The names around */
function around() {
  if (!RG) return;
  const B = $("rnb"),
    held = B.contains(document.activeElement);
  RV.nb = place();
  RV.hot = Math.min(RV.hot ?? 0, RV.nb.length - 1);
  B.replaceChildren(
    ...RV.nb
      .map((x, i) => {
        const t = nodeT(x.id);
        x.e = el(
          "button",
          {
            type: "button",
            class: "rn r-" + t,
            style: "--c:" + RCOL[t] + ";width:" + (x.bw || RV.nw) + "px",
            onclick: () => ride(x.id, x),
            onpointerenter: () => hotN(i),
            onfocus: () => hotN(i),
          },
          rsign(t, 34),
          el(
            "span",
            {},
            el("small", {}, RT[t][0]),
            el("b", {}, nodeN(x.id)),
            x.way ? el("small", {}, "forbi " + x.way.map((w) => nodeN(w)).join(" og ")) : x.why ? el("small", {}, x.why) : null,
          ),
        );
        return x;
      })
      .map((x) => x.e),
    ...(RV.id && RV.style === "rom" && !small()
      ? RV.doors.map((d) =>
          el(
            "button",
            {
              type: "button",
              class: "rdr",
              style: "--c:" + RCOL[d.t] + ";left:" + d.sx + "px;top:" + d.y + "px",
              title: "Vis flere",
              onclick: () => {
                (RV.tpage ||= {})[d.t] = (RV.tpage[d.t] || 0) + 1;
                if (RV.tpage[d.t] * d.dn >= d.all) RV.tpage[d.t] = 0;
                around();
              },
            },
            rsign(d.t, 20),
            el("b", {}, RT[d.t][1]),
            " " + nf(d.all),
          ),
        )
      : []),
  );
  if (held) R0().focus({ preventScroll: true });
  hotN(RV.hot);
  const M2 = $("rmore");
  M2.hidden = RV.pages < 2;
  measure();
}
function hotN(i) {
  RV.hot = i;
  RV.nb.forEach((x, k) => x.e?.classList.toggle("hot", k === i));
  rwake();
}
function rsay() {
  const D = rdots,
    L = [];
  if (RV.style !== "rom" || !RV.id)
    L.push(RV.style === "sky" ? "Hver stjerne er en rad i utvalget" : "Hvert punkt på veggen er en rad i utvalget");
  if (RV.style !== "sky" && (RV.style === "pyr" || !RV.id) && D?.coins)
    L.push("Hver figur er " + nf(FIGURE) + " innbyggere, hver mynt " + COIN + " mrd. kr statlige utgifter");
  if (RV.style === "rom" && RV.crowd) L.push(RV.crowd.w);
  if (RV.nb.some((x) => x.ki) && RV.id) L.push(RV.style === "rom" ? "KI har koblet tjenester og lover" : "Stiplet: KI har koblet dem");
  $("rfs").textContent = $("app").matches(".full") ? "Avslutt fullskjerm" : "Fullskjerm";
  $("rsay").hidden = rH < 620;
  $("rsay").textContent = L.map((x) => x + ".").join(" ");
}
/* The types as switches. With all on, a press on one leaves only that one. */
function rtypes() {
  const n = new Map(RTK.map((t) => [t, 0]));
  for (const x of RV.direct || []) n.set(nodeT(x.id), n.get(nodeT(x.id)) + 1);
  const all = RV.on.size === RTK.length;
  $("rty").replaceChildren(
    el("button", { type: "button", "aria-pressed": all, onclick: () => setOn(new Set(RTK)) }, "Alle veier"),
    ...RTK.map((t, i) =>
      el(
        "button",
        {
          type: "button",
          "aria-pressed": !all && RV.on.has(t),
          style: "--c:" + RCOL[t],
          class: n.get(t) ? "" : "far",
          title: RT[t][1] + (n.get(t) ? "" : ": ingen rett herfra. Trykk for å hoppe forbi det som er imellom."),
          onclick: () => {
            const o = new Set(all ? [] : RV.on);
            o.has(t) ? o.delete(t) : o.add(t);
            setOn(o.size ? o : new Set(RTK));
          },
        },
        rsign(t, 18),
        RT[t][1],
        n.get(t) ? el("small", {}, nf(n.get(t))) : null,
      ),
    ),
  );
}
function setOn(o) {
  RV.on = o;
  RV.page = RV.hot = 0;
  RV.tpage = {};
  load();
}
function rtrail() {
  const L = RV.trail.slice(-(small() ? 2 : 6));
  $("rtr").replaceChildren(
    el("button", { type: "button", onclick: () => outside() }, A.name || "Utvalget"),
    ...L.map((id, i) =>
      el(
        "button",
        {
          type: "button",
          style: "--c:" + RCOL[nodeT(id)],
          onclick: () => ((RV.trail = RV.trail.slice(0, RV.trail.length - L.length + i)), ride(id, null, 1)),
        },
        rsign(nodeT(id), 16),
        el("span", {}, nodeN(id)),
      ),
    ),
  );
  $("rlv").replaceChildren(
    ...RLEV.map((w, i) =>
      el(
        "button",
        { type: "button", "aria-pressed": RV.lev === i, disabled: i > 0 && !RV.id && !RV.nb.length, onclick: () => setLev(i) },
        el("span", {}, w),
      ),
    ),
  );
}
/* The nodes that can be reached from here */
async function load() {
  const my = (RV.ask = (RV.ask || 0) + 1);
  await graph();
  let L;
  if (!RV.id) {
    const seen = new Set();
    L = vis.map((r) => ({ id: nodeId(r), w: r.size || 0 })).filter((x) => x.id && !seen.has(x.id) && seen.add(x.id));
    const top = {};
    for (const x of L)
      if (x.id[0] === "d")
        x.w =
          (RG.svc.get(+x.id.slice(1)) || []).length * 5 +
          (RG.down.get(+x.id.slice(1)) || []).length +
          (RG.form.get(+x.id.slice(1)) || []).length +
          (RG.up.get(+x.id.slice(1)) || []).length / 9;
    for (const x of L) if (x.id[0] === "s") x.w = RG.svcKom.get(+x.id.slice(1))?.length || 0;
    L.sort((a, b) => b.w - a.w);
    RV.direct = L;
    L = L.filter((x) => (top[nodeT(x.id)] = (top[nodeT(x.id)] || 0) + 1) <= 60);
    L = L.filter((x) => RV.on.has(nodeT(x.id)));
  } else {
    RV.direct = await ties(RV.id);
    L = await reach(RV.id, RV.on);
  }
  if (my !== RV.ask || !isReise()) return;
  RV.all = L;
  // Going back, the node one came from is the one that is chosen
  const back = RV.came && L.findIndex((x) => x.id === RV.came);
  RV.hot = 0;
  around();
  if (back > 0) {
    const i = RV.nb.findIndex((x) => x.id === RV.came);
    if (i >= 0) hotN(i);
  }
  RV.came = null;
  rtypes();
  rtrail();
  rsay();
}
/* Go to a node */
function ride(id, from, back) {
  const old = RV.id;
  if (id === old) return;
  if (old && !back) RV.trail.push(old);
  if (back) RV.came = old;
  RV.id = id;
  RV.page = 0;
  RV.tpage = {};
  RV.lev = Math.max(1, Math.min(RV.lev || 2, nodeT(id) === "par" ? 4 : 3));
  if (!old) RV.lev = 2;
  RV.acc = 0;
  RV.grow = calm ? 1 : 0.02;
  const s = from?.sx != null ? Math.sign(from.sx - rW / 2) : 0;
  RV.dx = back ? 0 : s * 5;
  RV.dz = back ? 9 : -9;
  RV.yawT = (RV.yawT || 0) + (s * Math.PI) / (RV.style === "pyr" ? 2 : 5);
  const k = [...id].reduce((n, c) => n * 31 + c.charCodeAt(0), 7) % 100003,
    a = hsh(k) * 6.283,
    r = 14 + 30 * hsh(k + 0.4);
  RV.star = [Math.cos(a) * r, (2.5 - RT[nodeT(id)][2]) * 7, Math.sin(a) * r];
  RV.sx ||= [...RV.star];
  RV.nb.forEach((x) => x.e?.remove());
  RV.nb = [];
  RV.crowd = null;
  rcardNow();
  rtrail();
  load();
  R0().focus({ preventScroll: true });
}
function outside() {
  RV.came = RV.id;
  RV.id = null;
  RV.lev = 0;
  RV.trail = [];
  RV.grow = calm ? 1 : 0.02;
  RV.crowd = null;
  RV.yawT = Math.round((RV.yawT || 0) / (Math.PI / 2)) * (Math.PI / 2) + 0.5;
  rcardNow();
  load();
}
const goBack = () => (RV.trail.length ? ride(RV.trail.pop(), null, 1) : RV.id && outside());
function setLev(v) {
  v = Math.max(0, Math.min(4, v));
  if (!RV.id) {
    if (v > 0 && RV.nb[RV.hot]) ride(RV.nb[RV.hot].id, RV.nb[RV.hot]);
    return;
  }
  if (v === 0) return outside();
  if (v === RV.lev) return;
  RV.lev = v;
  rcardNow();
  around();
  rtrail();
}
/* One step in or out. Past the text of a paragraph there is nothing more; out of a paragraph that was gone into from its law, is the law. */
function step(dir, at) {
  const go = dir > 0 && RV.lev >= 3 && at?.closest?.("[data-go]");
  if (go) return ride(go.dataset.go);
  setLev(RV.lev + dir);
}
const RKEY = {
  ArrowRight: () => r_turn(1),
  ArrowLeft: () => r_turn(-1),
  ArrowUp: () => RV.nb[RV.hot] && ride(RV.nb[RV.hot].id, RV.nb[RV.hot]),
  ArrowDown: goBack,
  Backspace: goBack,
  "+": () => step(1),
  "-": () => step(-1),
  PageDown: () => pageN(1),
  PageUp: () => pageN(-1),
};
function r_turn(k) {
  const n = RV.nb.length;
  if (!n) return;
  const i = RV.hot + k;
  if (i >= n || i < 0) {
    if (RV.pages > 1) {
      pageN(k);
      hotN(k > 0 ? 0 : RV.nb.length - 1);
    } else hotN((i + n) % n);
  } else hotN(i);
  RV.nb[RV.hot].e.focus({ preventScroll: true });
}
function pageN(k) {
  RV.page += k;
  RV.hot = 0;
  around();
}
function rbuild() {
  const B = R0();
  if (B.firstChild) return;
  B.append(
    el("canvas", { id: "rc", "aria-hidden": "true" }),
    el("div", { id: "rnb", role: "group", "aria-label": "Veier videre" }),
    el("article", { id: "rcard", "aria-labelledby": "rh", "aria-live": "polite", hidden: true }),
    el("nav", { id: "rtr", "aria-label": "Veien du har gått" }),
    el(
      "div",
      { id: "rtp" },
      el(
        "div",
        { id: "rst", role: "group", "aria-label": "Rom" },
        RSTYLE.map(([k, w]) =>
          el(
            "button",
            {
              type: "button",
              "aria-pressed": RV.style === k,
              onclick: (e) => {
                RV.style = k;
                for (const b of $("rst").children) b.setAttribute("aria-pressed", b === e.currentTarget);
                RV.grow = calm ? 1 : 0.3;
                rcardNow();
                around();
                rsay();
              },
            },
            w,
          ),
        ),
      ),
      el("button", { type: "button", id: "rfs", onclick: () => ($("full").click(), rsay()) }, "Fullskjerm"),
    ),
    el("div", { id: "rlv", role: "group", "aria-label": "Oppløsning" }),
    el("button", { type: "button", id: "rmore", hidden: true, onclick: () => pageN(1) }, "Flere veier"),
    el("div", { id: "rty", role: "group", "aria-label": "Hvor du vil hoppe" }),
    el("p", { id: "rsay" }),
    el(
      "p",
      { id: "rhl" },
      el("kbd", {}, "Rull"),
      " dypere ",
      el("kbd", {}, "←"),
      el("kbd", {}, "→"),
      " velg ",
      el("kbd", {}, "↑"),
      " fram ",
      el("kbd", {}, "↓"),
      " tilbake",
    ),
  );
  rg = $("rc").getContext("2d");
  let cool = 0,
    drag = null,
    pin = null;
  B.addEventListener(
    "wheel",
    (e) => {
      if (e.target.closest("#rty,#rtr")) return;
      const box = e.target.closest(".rbd"),
        d = e.deltaMode ? e.deltaY * 30 : e.deltaY,
        now = performance.now();
      // A text that is longer than the card is read with the wheel, and at its end the wheel is the resolution again
      if (box && !e.target.closest("[data-go]") && box.scrollHeight > box.clientHeight + 4 && !e.ctrlKey) {
        const end = d > 0 ? box.scrollTop + box.clientHeight >= box.scrollHeight - 2 : box.scrollTop <= 0;
        if (!end) {
          RV.read = now;
          return;
        }
        if (now - (RV.read || 0) < 350) {
          RV.read = now;
          return e.preventDefault();
        }
      }
      e.preventDefault();
      if (now < cool) return;
      if (Math.sign(d) !== Math.sign(RV.acc)) RV.acc = 0;
      RV.acc += d / 110;
      if (Math.abs(RV.acc) >= 0.9) {
        const k = Math.sign(RV.acc);
        RV.acc = 0;
        cool = now + 260;
        step(k, e.target);
      }
      clearTimeout(RV.rest);
      RV.rest = setTimeout(() => ((RV.acc = 0), rwake()), 260);
      rwake();
    },
    { passive: false },
  );
  B.addEventListener("pointermove", (e) => {
    const r = B.getBoundingClientRect();
    if (drag) {
      RV.yawT = drag.a - (e.clientX - drag.x) / 260;
      RV.pitchT = clamp(drag.b + (e.clientY - drag.y) / 420, -0.7, 0.9);
    } else if (e.pointerType === "mouse") {
      RV.mx = ((e.clientX - r.left) / rW) * 2 - 1;
      RV.my = -(((e.clientY - r.top) / rH) * 2 - 1);
    }
    rwake();
  });
  $("rc").addEventListener("pointerdown", (e) => {
    drag = { x: e.clientX, y: e.clientY, a: RV.yawT || 0, b: RV.pitchT || 0 };
    $("rc").setPointerCapture(e.pointerId);
    B.focus({ preventScroll: true });
  });
  for (const k of ["pointerup", "pointercancel"]) $("rc").addEventListener(k, () => (drag = null));
  B.addEventListener(
    "touchmove",
    (e) => {
      if (e.touches.length !== 2) return;
      e.preventDefault();
      const l = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
      pin ??= l;
      if (l > pin * 1.3 || l < pin / 1.3) {
        step(l > pin ? 1 : -1);
        pin = l;
      }
    },
    { passive: false },
  );
  B.addEventListener("touchend", () => (pin = null));
  B.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest("input")) return;
    if (e.target.closest(".rbd") && RV.lev > 2 && /^(Arrow(Up|Down)|Page)/.test(e.key)) return;
    const f = RKEY[e.key];
    if (!f) return;
    e.preventDefault();
    e.stopPropagation();
    f();
  });
}
/* Called whenever the page is drawn anew: is this the picture, and is it still the same choice? */
function reiseDraw() {
  const on = isReise(),
    B = R0();
  if (B.hidden === !on && !on) return;
  B.hidden = !on;
  $("app").classList.toggle("onr", on);
  $("stage").classList.toggle("rei", on);
  if (!on) return $("app").classList.toggle("notime", !!A.notime);
  // The journey has no clock of its own: what stands there is how it is now
  if (playing) {
    playing = false;
    S.tf = null;
    S.t = Math.min(S.to, nowT());
    mark();
  }
  rbuild();
  $("app").classList.add("notime");
  RV.y3 ??= flY(5);
  const key = A.id + "|" + vis.length + "|" + (vis[0]?.id || "") + "|" + (sel?.id || "");
  if (RV.key !== key) {
    const other = RV.key.split("|")[0] !== A.id;
    RV.key = key;
    if (other) {
      RV.id = null;
      RV.lev = 0;
      RV.trail = [];
      RV.on = new Set(RTK);
      RV.yawT ??= 0.5;
    }
    rcardNow();
    if (/^(vb|pic)?$/.test(document.activeElement?.id || "")) setTimeout(() => B.focus({ preventScroll: true }));
    graph().then(() => {
      const id = sel && nodeId(sel);
      id && id !== RV.id ? ride(id) : load();
    });
  }
  rwake();
}
