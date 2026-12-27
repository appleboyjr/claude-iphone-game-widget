// Chess Trainer. Board: 64 cells, 0 = top left (black side). "PNBRQK" white (you), "pnbrqk" black, "." empty.
const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

function parse(fen) {
  const p = fen.split(" "), b = [];
  for (const ch of p[0]) {
    if (ch === "/") continue;
    if (ch >= "1" && ch <= "8") for (let i = 0; i < +ch; i++) b.push(".");
    else b.push(ch);
  }
  const ep = p[3] === "-" ? -1 : (8 - +p[3][1]) * 8 + p[3].charCodeAt(0) - 97;
  return { b, w: p[1] === "w", c: p[2] === "-" ? "" : p[2], ep, h: +(p[4] || 0), n: +(p[5] || 1) };
}
function toFen(g) {
  let s = "";
  for (let r = 0; r < 8; r++) {
    let e = 0;
    for (let f = 0; f < 8; f++) {
      const p = g.b[r * 8 + f];
      if (p === ".") e++;
      else { if (e) s += e; e = 0; s += p; }
    }
    if (e) s += e;
    if (r < 7) s += "/";
  }
  const ep = g.ep < 0 ? "-" : "abcdefgh"[g.ep % 8] + (8 - (g.ep >> 3));
  return `${s} ${g.w ? "w" : "b"} ${g.c || "-"} ${ep} ${g.h} ${g.n}`;
}

const isW = p => p !== "." && p < "a";
const own = (p, w) => p !== "." && (p < "a") === w;
const KN = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const ORTH = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const ALL = DIAG.concat(ORTH);
const on = (r, f) => r >= 0 && r < 8 && f >= 0 && f < 8;

// Is square s attacked by side w?
function attacked(b, s, w) {
  const r = s >> 3, f = s & 7;
  const is = (dr, df, a) => on(r + dr, f + df) && b[(r + dr) * 8 + f + df] === (w ? a : a.toLowerCase());
  const pr = w ? 1 : -1;
  if (is(pr, -1, "P") || is(pr, 1, "P")) return true;
  if (KN.some(d => is(d[0], d[1], "N")) || ALL.some(d => is(d[0], d[1], "K"))) return true;
  for (let i = 0; i < 8; i++) {
    const [dr, df] = ALL[i];
    let y = r + dr, x = f + df;
    while (on(y, x)) {
      const p = b[y * 8 + x];
      if (p !== ".") {
        if (own(p, w)) {
          const u = p.toUpperCase();
          if (u === "Q" || u === (i < 4 ? "B" : "R")) return true;
        }
        break;
      }
      y += dr; x += df;
    }
  }
  return false;
}
const inCheck = (g, w) => attacked(g.b, g.b.indexOf(w ? "K" : "k"), !w);

// A move is [from, to, promotion]
function pseudo(g) {
  const out = [], b = g.b, w = g.w;
  for (let s = 0; s < 64; s++) {
    const p = b[s];
    if (!own(p, w)) continue;
    const r = s >> 3, f = s & 7, u = p.toUpperCase();
    const add = t => {
      if (u === "P" && (t < 8 || t >= 56)) for (const q of "QRBN") out.push([s, t, q]);
      else out.push([s, t]);
    };
    if (u === "P") {
      const d = w ? -1 : 1, y = r + d;
      if (!on(y, f)) continue;
      if (b[y * 8 + f] === ".") {
        add(y * 8 + f);
        if (r === (w ? 6 : 1) && b[(y + d) * 8 + f] === ".") add((y + d) * 8 + f);
      }
      for (const x of [f - 1, f + 1]) {
        if (!on(y, x)) continue;
        const t = y * 8 + x;
        if (own(b[t], !w) || t === g.ep) add(t);
      }
    } else if (u === "N" || u === "K") {
      for (const [dr, df] of u === "N" ? KN : ALL) {
        if (on(r + dr, f + df) && !own(b[(r + dr) * 8 + f + df], w)) add((r + dr) * 8 + f + df);
      }
      if (u === "K" && s === (w ? 60 : 4) && !attacked(b, s, !w)) {
        const R = w ? "R" : "r";
        if (g.c.includes(w ? "K" : "k") && b[s + 3] === R && b[s + 1] === "." && b[s + 2] === "." &&
          !attacked(b, s + 1, !w) && !attacked(b, s + 2, !w)) add(s + 2);
        if (g.c.includes(w ? "Q" : "q") && b[s - 4] === R && b[s - 1] === "." && b[s - 2] === "." && b[s - 3] === "." &&
          !attacked(b, s - 1, !w) && !attacked(b, s - 2, !w)) add(s - 2);
      }
    } else {
      for (const [dr, df] of u === "B" ? DIAG : u === "R" ? ORTH : ALL) {
        let y = r + dr, x = f + df;
        while (on(y, x) && !own(b[y * 8 + x], w)) {
          add(y * 8 + x);
          if (b[y * 8 + x] !== ".") break;
          y += dr; x += df;
        }
      }
    }
  }
  return out;
}
const LOSES = { 0: "q", 4: "kq", 7: "k", 56: "Q", 60: "KQ", 63: "K" };
function make(g, m) {
  const [s, t, q] = m, b = g.b.slice(), p = b[s], u = p.toUpperCase();
  const take = b[t] !== "." || (u === "P" && t === g.ep);
  b[t] = q ? (g.w ? q : q.toLowerCase()) : p;
  b[s] = ".";
  if (u === "P" && t === g.ep) b[t + (g.w ? 8 : -8)] = ".";
  if (u === "K" && t - s === 2) { b[s + 1] = b[s + 3]; b[s + 3] = "."; }
  if (u === "K" && s - t === 2) { b[s - 1] = b[s - 4]; b[s - 4] = "."; }
  let c = g.c;
  for (const x of (LOSES[s] || "") + (LOSES[t] || "")) c = c.replace(x, "");
  return { b, w: !g.w, c, ep: u === "P" && Math.abs(t - s) === 16 ? (s + t) / 2 : -1, h: u === "P" || take ? 0 : g.h + 1, n: g.n + (g.w ? 0 : 1) };
}
const legal = g => pseudo(g).filter(m => !inCheck(make(g, m), g.w));
function perft(g, d) {
  if (!d) return 1;
  let n = 0;
  for (const m of legal(g)) n += perft(make(g, m), d - 1);
  return n;
}

// Evaluation: values and tables of the web app's fallback engine (src/engine.js)
const VAL = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 };
const tab = s => s.split(" ").map(Number);
const PST = {
  P: tab("0 0 0 0 0 0 0 0 50 50 50 50 50 50 50 50 10 10 20 30 30 20 10 10 5 5 10 25 25 10 5 5 0 0 0 20 20 0 0 0 5 -5 -10 0 0 -10 -5 5 5 10 10 -20 -20 10 10 5 0 0 0 0 0 0 0 0"),
  N: tab("-50 -40 -30 -30 -30 -30 -40 -50 -40 -20 0 0 0 0 -20 -40 -30 0 10 15 15 10 0 -30 -30 5 15 20 20 15 5 -30 -30 0 15 20 20 15 0 -30 -30 5 10 15 15 10 5 -30 -40 -20 0 5 5 0 -20 -40 -50 -40 -30 -30 -30 -30 -40 -50"),
  B: tab("-20 -10 -10 -10 -10 -10 -10 -20 -10 0 0 0 0 0 0 -10 -10 0 5 10 10 5 0 -10 -10 5 5 10 10 5 5 -10 -10 0 10 10 10 10 0 -10 -10 10 10 10 10 10 10 -10 -10 5 0 0 0 0 5 -10 -20 -10 -10 -10 -10 -10 -10 -20"),
  R: tab("0 0 0 0 0 0 0 0 5 10 10 10 10 10 10 5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 0 0 0 5 5 0 0 0"),
  Q: tab("-20 -10 -10 -5 -5 -10 -10 -20 -10 0 0 0 0 0 0 -10 -10 0 5 5 5 5 0 -10 -5 0 5 5 5 5 0 -5 0 0 5 5 5 5 0 -5 -10 5 5 5 5 5 0 -10 -10 0 5 0 0 0 0 -10 -20 -10 -10 -5 -5 -10 -10 -20"),
  K: tab("-30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -20 -30 -30 -40 -40 -30 -30 -20 -10 -20 -20 -20 -20 -20 -20 -10 20 20 0 0 0 0 20 20 20 30 10 0 0 10 30 20"),
};
function evaluate(g) {
  let s = 0;
  for (let i = 0; i < 64; i++) {
    const p = g.b[i];
    if (p === ".") continue;
    const u = p.toUpperCase();
    if (p === u) s += VAL[u] + PST[u][i];
    else s -= VAL[u] + PST[u][(7 - (i >> 3)) * 8 + (i & 7)];
  }
  return g.w ? s : -s;
}
const gain = (g, m) => (g.b[m[1]] === "." ? 0 : VAL[g.b[m[1]].toUpperCase()] * 10 - VAL[g.b[m[0]].toUpperCase()] / 10 + 10000);
function quiesce(g, a, z, d) {
  const stand = evaluate(g);
  if (stand >= z || !d) return stand;
  if (stand > a) a = stand;
  for (const m of pseudo(g).filter(m => g.b[m[1]] !== ".").sort((x, y) => gain(g, y) - gain(g, x))) {
    const n = make(g, m);
    if (inCheck(n, g.w)) continue;
    const s = -quiesce(n, -z, -a, d - 1);
    if (s >= z) return s;
    if (s > a) a = s;
  }
  return a;
}
// Every legal move with its score: the move, the best answer, then captures
function rank(g) {
  const until = Date.now() + 700;
  return legal(g).sort((x, y) => gain(g, y) - gain(g, x)).map(m => {
    const n = make(g, m), replies = legal(n);
    let s;
    if (!replies.length) s = inCheck(n, n.w) ? 30000 : 0;
    else if (Date.now() > until) s = -evaluate(n);
    else {
      let best = -1e9;
      for (const r of replies) {
        const after = make(n, r);
        let v;
        if (inCheck(after, after.w) && !legal(after).length) v = 29000;
        else v = -quiesce(after, -1e9, -best, 4);
        if (v > best) best = v;
        if (Date.now() > until) break;
      }
      s = -best;
    }
    return { m, s: n.h >= 100 && s < 29000 ? 0 : s };
  }).sort((x, y) => y.s - x.s);
}
// The opponent is made to be beatable: it often takes a second-best move
function reply(g) {
  const list = rank(g);
  if (list[0].s > 29000) return list[0].m;
  const slack = Math.random() < 0.25 ? 220 : 60;
  const pool = list.filter(x => x.s >= list[0].s - slack);
  return pool[Math.floor(Math.random() * pool.length)].m;
}

const key = g => toFen(g).split(" ").slice(0, 4).join(" ");
function result(g, seen) {
  if (!legal(g).length) return inCheck(g, g.w) ? (g.w ? "lost" : "won") : "stalemate";
  if (g.h >= 100) return "draw";
  if (seen.filter(k => k === key(g)).length >= 3) return "draw";
  const rest = g.b.filter(p => p !== "." && p !== "K" && p !== "k");
  if (!rest.length || (rest.length === 1 && "NBnb".includes(rest[0]))) return "draw";
  return null;
}
function fresh() {
  return { fen: START, sel: null, targets: [], last: null, hist: [], seen: [], over: null,
    cands: [[52, 36], [62, 45], [51, 35], [57, 42]], pick: 0, hint: false, prev: null };
}
// Your best few moves, for the hint and for the sizes with no tappable board
function suggest(s) {
  s.pick = 0;
  s.cands = s.over ? [] : rank(parse(s.fen)).filter(x => !x.m[2] || x.m[2] === "Q").slice(0, 4).map(x => [x.m[0], x.m[1]]);
}
function play(s, from, to) {
  let g = parse(s.fen);
  const m = legal(g).find(x => x[0] === from && x[1] === to && (!x[2] || x[2] === "Q"));
  if (!m) return false;
  s.hist = s.hist.concat([{ fen: s.fen, last: s.last }]).slice(-150);
  g = make(g, m);
  s.seen = s.seen.concat(key(g)).slice(-101);
  s.last = [from, to];
  s.over = result(g, s.seen);
  if (!s.over) {
    const r = reply(g);
    g = make(g, r);
    s.seen = s.seen.concat(key(g)).slice(-101);
    s.last = [r[0], r[1]];
    s.over = result(g, s.seen);
  }
  s.fen = toFen(g);
  s.sel = null; s.targets = []; s.hint = false; s.prev = null;
  suggest(s);
  return true;
}
// Mark each target: a ring if the piece can be taken there for a loss
function select(s, i) {
  const g = parse(s.fen);
  const moves = legal(g).filter(m => m[0] === i && (!m[2] || m[2] === "Q"));
  if (!moves.length) { s.sel = null; s.targets = []; return; }
  s.sel = i;
  s.targets = moves.map(m => {
    const n = make(g, m), mine = VAL[n.b[m[1]].toUpperCase()], got = g.b[m[1]] === "." ? 0 : VAL[g.b[m[1]].toUpperCase()];
    const hits = legal(n).filter(r => r[1] === m[1]);
    const cheap = hits.some(r => VAL[n.b[r[0]].toUpperCase()] < mine);
    const bad = hits.length > 0 && got < mine && (cheap || !attacked(n.b, m[1], true));
    return [m[1], bad ? 1 : 0];
  });
}

// ---- cards
// Blackjack rules, daily chips, statistics and teaching table. 6 decks, fresh shoe each hand, dealer stands on soft 17
// and peeks, blackjack 3:2, double any 2 cards, double after split, one split, split aces one card, no surrender.
// Card = 0..51: rank c % 13 (0 = ace), suit c / 13. All functions are pure: state is plain JSON, time and rng come in.
// bj-data begin (written by test/bj_compute.js, never edit by hand)
const BJ_T = {"h5":"HHHHHHHHHH","h6":"HHHHHHHHHH","h7":"HHHHHHHHHH","h8":"HHHHHHHHHH","h9":"HDDDDHHHHH","h10":"DDDDDDDDHH","h11":"DDDDDDDDDH","h12":"HHSSSHHHHH","h13":"SSSSSHHHHH","h14":"SSSSSHHHHH","h15":"SSSSSHHHHH","h16":"SSSSSHHHHH","h17":"SSSSSSSSSS","h18":"SSSSSSSSSS","h19":"SSSSSSSSSS","h20":"SSSSSSSSSS","h4":"HHHHHHHHHH","s12":"HHHHHHHHHH","s13":"HHHDDHHHHH","s14":"HHHDDHHHHH","s15":"HHDDDHHHHH","s16":"HHDDDHHHHH","s17":"HDDDDHHHHH","s18":"SddddSSHHH","s19":"SSSSSSSSSS","s20":"SSSSSSSSSS","p2":"PPPPPPHHHH","p3":"PPPPPPHHHH","p4":"HHHPPHHHHH","p5":"DDDDDDDDHH","p6":"PPPPPHHHHH","p7":"PPPPPPHHHH","p8":"PPPPPPPPPP","p9":"PPPPPSPPSS","p10":"SSSSSSSSSS","pA":"PPPPPPPPPP"};
const BJ_EV = {"h5":"-29 -13 -58,-25 -10 -50,-21 -6 -41,-16 -2 -32,-15 0 -30,-47 -12 -95,-51 -19 -102,-54 -27 -108,-54 -31 -108,-67 -28 -133","h6":"-29 -14 -56,-25 -11 -48,-20 -7 -39,-16 -3 -30,-15 -1 -27,-47 -15 -89,-51 -22 -100,-54 -29 -106,-54 -34 -106,-67 -31 -130","h7":"-29 -11 -43,-25 -8 -35,-20 -4 -27,-16 0 -18,-15 3 -13,-47 -7 -58,-51 -21 -85,-54 -29 -95,-54 -32 -95,-67 -31 -113","h8":"-29 -2 -20,-25 1 -13,-20 5 -5,-16 8 2,-15 12 10,-48 8 -18,-51 -6 -45,-54 -21 -71,-54 -25 -75,-66 -20 -81","h9":"-29 8 7,-25 11 13,-20 14 20,-16 17 26,-15 20 33,-48 18 12,-51 10 -2,-54 -5 -30,-54 -15 -46,-66 -7 -43","h10":"-29 19 37,-25 21 42,-21 24 48,-16 27 53,-15 29 59,-48 26 40,-51 20 29,-54 12 15,-54 3 -1,-66 8 -1","h11":"-29 24 48,-25 27 53,-21 29 58,-16 32 63,-15 34 68,-48 29 47,-51 23 35,-54 16 23,-54 12 18,-66 15 13","h12":"-29 -25 -51,-25 -23 -46,-21 -21 -42,-16 -19 -38,-15 -17 -34,-48 -22 -51,-51 -27 -62,-54 -34 -74,-54 -38 -79,-67 -35 -83","h13":"-29 -31 -62,-25 -29 -58,-21 -27 -55,-16 -26 -51,-15 -24 -47,-48 -27 -59,-51 -33 -70,-54 -39 -80,-54 -42 -86,-67 -40 -88","h14":"-29 -36 -73,-25 -35 -70,-21 -34 -67,-16 -32 -64,-15 -30 -60,-48 -32 -68,-51 -37 -76,-54 -43 -87,-54 -46 -93,-67 -44 -93","h15":"-29 -42 -84,-25 -41 -82,-21 -40 -80,-16 -39 -77,-15 -37 -74,-48 -37 -75,-51 -42 -84,-54 -47 -95,-54 -50 -101,-67 -48 -99","h16":"-29 -47 -94,-25 -46 -93,-21 -46 -91,-16 -45 -90,-16 -43 -85,-48 -41 -82,-51 -45 -91,-54 -50 -101,-54 -53 -107,-66 -52 -103","h17":"-15 -54 -107,-12 -53 -106,-8 -53 -106,-4 -52 -104,1 -50 -101,-11 -48 -96,-38 -50 -100,-42 -55 -110,-42 -58 -116,-48 -56 -111","h18":"12 -62 -125,15 -62 -124,17 -61 -123,20 -61 -122,28 -60 -121,40 -59 -117,10 -59 -117,-19 -61 -123,-17 -64 -129,-10 -63 -126","h19":"39 -73 -146,40 -73 -145,42 -72 -145,44 -72 -145,49 -72 -144,62 -71 -143,59 -71 -142,28 -71 -143,7 -73 -145,28 -73 -146","h20":"64 -85 -171,65 -85 -171,66 -85 -171,67 -85 -171,70 -85 -170,77 -85 -170,79 -85 -170,76 -85 -170,56 -85 -169,65 -86 -171","h4":"-29 -11,-25 -8,-21 -5,-16 0,-15 1,-47 -9,-51 -16,-54 -24,-54 -29,-67 -25","s12":"-29 8,-25 11,-21 13,-16 16,-15 19,-47 16,-51 9,-54 0,-54 -7,-67 -2","s13":"-29 5 -7,-25 7 0,-21 10 7,-16 14 14,-15 16 19,-47 12 -18,-51 5 -31,-54 -3 -44,-54 -10 -51,-67 -6 -62","s14":"-29 2 -7,-25 5 0,-20 8 7,-16 12 14,-15 14 19,-47 8 -18,-51 2 -31,-54 -7 -45,-54 -14 -51,-67 -10 -62","s15":"-29 0 -7,-25 3 -1,-20 6 6,-16 9 13,-15 12 18,-47 4 -18,-51 -3 -31,-54 -11 -45,-54 -17 -51,-67 -13 -62","s16":"-29 -2 -7,-25 1 -1,-20 4 6,-16 7 13,-15 10 19,-47 -1 -18,-51 -7 -32,-54 -15 -46,-54 -21 -52,-67 -17 -63","s17":"-15 0 0,-11 3 6,-7 6 12,-4 10 20,1 13 26,-10 5 -1,-38 -7 -25,-42 -15 -39,-42 -20 -45,-48 -18 -54","s18":"12 6 12,15 9 18,18 12 25,20 15 30,28 19 38,40 17 22,11 4 -3,-18 -10 -28,-18 -14 -34,-10 -10 -36","s19":"39 12 24,41 15 30,42 18 35,44 21 41,49 24 48,62 22 32,60 15 19,29 1 -7,6 -9 -23,28 -1 -19","s20":"64 18 36,65 20 41,66 23 46,67 26 52,70 29 57,77 25 39,79 19 28,76 11 14,55 2 -2,66 8 -2","p2":"-29 -11 -59 -8,-25 -8 -50 -2,-21 -5 -42 5,-16 0 -32 15,-15 1 -30 21,-47 -9 -95 -1,-51 -16 -102 -17,-54 -24 -108 -36,-54 -29 -108 -47,-67 -25 -133 -41","p3":"-29 -14 -56 -13,-25 -11 -48 -6,-20 -7 -39 3,-16 -3 -30 13,-15 -1 -27 18,-47 -15 -89 -7,-51 -22 -100 -23,-54 -30 -107 -41,-54 -34 -106 -52,-67 -31 -130 -46","p4":"-29 -2 -20 -16,-25 1 -13 -8,-20 5 -5 1,-16 8 3 11,-15 12 10 16,-47 9 -18 -13,-51 -6 -45 -29,-54 -21 -72 -47,-54 -25 -75 -57,-66 -20 -81 -51","p5":"-29 19 37 -19,-25 21 43 -11,-20 24 48 -2,-16 27 54 8,-15 30 60 14,-48 26 40 -20,-51 20 29 -35,-54 12 15 -53,-54 3 0 -62,-66 8 0 -57","p6":"-29 -25 -51 -21,-25 -23 -46 -12,-20 -21 -42 -3,-16 -19 -38 7,-15 -17 -35 12,-48 -22 -52 -25,-51 -28 -63 -40,-54 -35 -75 -57,-54 -38 -80 -66,-66 -36 -83 -61","p7":"-29 -37 -74 -14,-25 -36 -71 -6,-20 -34 -68 3,-16 -33 -66 12,-16 -31 -62 19,-48 -33 -69 -9,-52 -38 -78 -39,-55 -44 -89 -55,-54 -47 -95 -63,-66 -45 -95 -62","p8":"-29 -47 -94 3,-25 -46 -92 10,-21 -46 -91 16,-17 -45 -90 24,-16 -43 -85 33,-48 -41 -82 22,-52 -45 -91 -8,-54 -51 -101 -41,-54 -54 -107 -48,-66 -51 -103 -39","p9":"12 -62 -125 19,14 -62 -125 24,17 -61 -123 30,20 -61 -122 37,28 -60 -121 44,40 -59 -117 37,10 -59 -117 21,-19 -61 -123 -10,-17 -64 -129 -29,-9 -63 -125 -12","p10":"64 -85 -171 36,65 -85 -171 40,66 -85 -171 45,67 -85 -171 51,70 -85 -170 57,77 -85 -170 51,79 -85 -170 39,76 -85 -170 22,56 -85 -169 5,65 -86 -171 15","pA":"-29 8 -6 49,-25 11 0 53,-21 13 7 58,-16 16 14 63,-15 19 19 68,-47 16 -18 48,-51 9 -31 36,-54 0 -45 24,-54 -7 -51 18,-67 -2 -62 13"};
const BJ_NEAR2 = "h12v4".split(" ");
const BJ_NEAR3 = "h16v10 s18vA".split(" ");
const BJ_NEARF = "".split(" ");
const BJ_NEARNS = "".split(" ");
const BJ_DEALER = {"2":[14,13,13,12,12,35],"3":[13,13,13,12,11,37],"4":[13,12,12,12,11,40],"5":[12,12,12,11,11,42],"6":[17,11,11,10,10,42],"7":[37,14,8,8,7,26],"8":[13,36,13,7,7,24],"9":[12,12,35,12,6,23],"10":[12,12,12,37,4,23],"A":[19,19,19,19,8,17]};
const BJ_BUST = {"4":0,"5":0,"6":0,"7":0,"8":0,"9":0,"10":0,"11":0,"12":31,"13":38,"14":46,"15":54,"16":61,"17":69,"18":77,"19":85,"20":92,"21":100};
// bj-data end
const BJ_STAKES = [10, 50, 100], BJ_DAILY = 1000, BJ_KEEP = 60, BJ_DECKS = 6;
const bjCopy = x => x == null ? null : JSON.parse(JSON.stringify(x));
const bjDay = now => new Date(+now + 7 * 36e5).toISOString().slice(0, 10);
const bjNextMidnight = now => (Math.floor((+now + 7 * 36e5) / 864e5) + 1) * 864e5 - 7 * 36e5;
const bjDiff = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const bjVal = c => Math.min(c % 13 + 1, 10);
function bjTotal(cards) {
  const hard = cards.reduce((a, c) => a + bjVal(c), 0), soft = hard <= 11 && cards.some(c => bjVal(c) === 1);
  return { total: soft ? hard + 10 : hard, soft };
}
const bjNatural = cards => cards.length === 2 && bjTotal(cards).total === 21;
const bjOpen = bj => !!bj && !bj.over;
const bjPair = cards => cards.length === 2 && bjVal(cards[0]) === bjVal(cards[1]);

// ---- cards: days and chips
function bjTrim(wallet) {
  while (wallet.days.length > BJ_KEEP) {
    const [, net, b, p] = wallet.days.shift(), old = wallet.old;
    old[net > 0 ? "won" : net < 0 ? "lost" : "even"]++; old.net += net; old.bj += b; old.pk += p;
  }
}
// closes a day that is over, unless a hand paid with that day's chips is still open. A day without a hand is not played.
// pk (optional here and in bjClaim / bjDeal): the poker hand, which holds its day the same way
function bjRoll(wallet, bj, now, pk) {
  const w = bjCopy(wallet), h = bjCopy(bj), day = w && w.day;
  if (day && day.d < bjDay(now) && !(bjOpen(h) && h.d === day.d) && !(pkOpen(pk) && pk.d === day.d)) {
    if (day.hands) { w.days.push([day.d, day.chips - BJ_DAILY, day.bj, day.pk]); bjTrim(w); }
    w.day = null;
  }
  return { wallet: w, bj: h };
}
function bjClaim(wallet, bj, now, pk) {
  const r = bjRoll(wallet, bj, now, pk), d = bjDay(now);
  if (r.wallet && (r.wallet.day || r.wallet.days.some(x => x[0] >= d))) return { ...r, ok: false };
  if (bjOpen(r.bj) || pkOpen(pk)) return { ...r, ok: false };
  const w = r.wallet || { first: d, day: null, days: [], old: { won: 0, lost: 0, even: 0, net: 0, bj: 0, pk: 0 }, acc: [0, 0] };
  w.day = { d, chips: BJ_DAILY, bj: 0, pk: 0, hands: 0 };
  return { wallet: w, bj: null, ok: true };
}
const bjStakes = wallet => wallet && wallet.day ? BJ_STAKES.filter(s => s <= wallet.day.chips) : [];

// ---- cards: the hand
function bjDraw(used, rng) {
  const left = new Array(52).fill(BJ_DECKS);
  for (const c of used) left[c]--;
  let k = Math.floor(rng() * (52 * BJ_DECKS - used.length));
  for (let c = 0; c < 52; c++) { if (k < left[c]) return c; k -= left[c]; }
  throw new Error("shoe");
}
const bjUsed = bj => bj.hands.reduce((a, h) => a.concat(h.c), bj.dealer.slice());
function bjSettle(w, bj, rng) {
  if (!bjNatural(bj.dealer) && bj.hands.some(h => bjTotal(h.c).total <= 21 && !(bjNatural(h.c) && !h.split)))
    while (bjTotal(bj.dealer).total < 17) bj.dealer.push(bjDraw(bjUsed(bj), rng));
  const d = bjTotal(bj.dealer).total, dn = bjNatural(bj.dealer);
  let back = 0, paid = 0;
  for (const h of bj.hands) {
    const t = bjTotal(h.c).total, n = !h.split && bjNatural(h.c);
    paid += h.bet; h.done = true;
    if (n || dn) back += n && dn ? h.bet : n ? h.bet * 5 / 2 : 0;
    else if (t <= 21) back += d > 21 || t > d ? h.bet * 2 : t === d ? h.bet : 0;
  }
  bj.over = true; bj.net = back - paid;
  w.day.chips += back; w.day.bj += bj.net; w.day.hands++;
}
function bjDeal(wallet, bj, stake, now, rng, pk) {
  const r = bjRoll(wallet, bj, now, pk), w = r.wallet;
  if (bjOpen(r.bj) || pkOpen(pk) || !w || !w.day || w.day.d !== bjDay(now) || !bjStakes(w).includes(stake)) return { ...r, ok: false };
  const used = [], draw = () => { const c = bjDraw(used, rng); used.push(c); return c; };
  const p1 = draw(), up = draw(), p2 = draw(), hole = draw();
  const h = { d: w.day.d, stake, dealer: [up, hole], hands: [{ c: [p1, p2], bet: stake, done: false, split: false }], at: 0, log: [], over: false, net: 0 };
  w.day.chips -= stake;
  if (bjNatural(h.dealer) || bjNatural(h.hands[0].c)) bjSettle(w, h, rng);
  return { wallet: w, bj: h, ok: true };
}
function bjMoves(wallet, bj) {
  if (!bjOpen(bj) || !wallet || !wallet.day) return [];
  const h = bj.hands[bj.at], rich = wallet.day.chips >= h.bet, out = ["H", "S"];
  if (h.c.length === 2 && rich) out.push("D");
  if (bj.hands.length === 1 && bjPair(h.c) && rich) out.push("P");
  return out;
}
function bjMove(wallet, bj, move, now, rng) {
  if (!bjMoves(wallet, bj).includes(move)) return { ...bjRoll(wallet, bj, now), ok: false };
  const w = bjCopy(wallet), g = bjCopy(bj), h = g.hands[g.at];
  const can = bjMoves(w, g), j = bjJudge(h.c, g.dealer[0], can, h.split);
  // only Hit and Stand are close in a neutral cell: a Double or a Split there is still wrong
  const ok = j.neutral && (move === "H" || move === "S") ? null : move === j.best;
  g.log.push({ cell: j.cell, move, best: j.best, ok, next: bjNext(j.cell, can, j.best) });
  if (ok !== null) { w.acc[1]++; if (ok) w.acc[0]++; }
  if (move === "S") h.done = true;
  else if (move === "H") h.c.push(bjDraw(bjUsed(g), rng));
  else if (move === "D") { w.day.chips -= h.bet; h.bet *= 2; h.c.push(bjDraw(bjUsed(g), rng)); h.done = true; }
  else {
    w.day.chips -= h.bet;
    g.hands = h.c.map(c => ({ c: [c], bet: h.bet, done: false, split: true }));
    for (const x of g.hands) { x.c.push(bjDraw(bjUsed(g), rng)); if (bjVal(x.c[0]) === 1) x.done = true; }
  }
  for (const x of g.hands) if (bjTotal(x.c).total >= 21) x.done = true;
  g.at = g.hands.findIndex(x => !x.done);
  if (g.at < 0) { g.at = g.hands.length - 1; bjSettle(w, g, rng); if (g.d < bjDay(now)) g.late = true; }   // left open overnight
  return { ...bjRoll(w, g, now), ok: true };
}

// ---- cards: teaching
const bjUpName = v => v === 1 ? "A" : String(v);
const bjCol = up => up === "A" ? 9 : Number(up) - 2;
const bjParse = cell => { const [row, up] = cell.split("v"); return { row, up, col: bjCol(up) }; };
function bjCell(cards, up, canSplit) {
  const x = bjTotal(cards);
  const row = canSplit && bjPair(cards) ? "p" + bjUpName(bjVal(cards[0])) : (x.soft ? "s" : "h") + x.total;
  return row + "v" + bjUpName(bjVal(up));
}
// best move for these cards among what is allowed; neutral = the exact cards or the sources do not agree
function bjJudge(cards, up, moves, split) {
  const pairNow = moves.includes("P"), cell = bjCell(cards, up, pairNow), { row, col } = bjParse(cell);
  const code = BJ_T[row][col], canD = moves.includes("D");
  const best = code === "D" ? canD ? "D" : "H" : code === "d" ? canD ? "D" : "S" : code;
  const two = cards.length === 2, has = list => list.includes(cell);
  let neutral = split ? has(BJ_NEAR2) || has(BJ_NEAR3) : two ? has(BJ_NEAR2) : has(BJ_NEAR3);
  if (two && !canD && (code === "D" || code === "d")) neutral = neutral || has(BJ_NEARF);
  if (!pairNow && bjPair(cards)) neutral = neutral || BJ_NEARNS.includes(bjCell(cards, up, true));
  return { cell, best, neutral };
}
// average result per 100 chips of each move of the cell
function bjEV(cell) {
  const { row, col } = bjParse(cell), v = BJ_EV[row].split(",")[col].split(" ").map(Number), out = {};
  v.forEach((x, i) => { out["SHDP"[i]] = x; });
  return out;
}
// the best of the other allowed moves, shown beside a right one
function bjNext(cell, moves, best) {
  const ev = bjEV(cell);
  return moves.filter(m => m !== best && ev[m] !== undefined).sort((a, b) => ev[b] - ev[a])[0];
}
const BJ_NAMES = { H: "Hit", S: "Stand", D: "Double", P: "Split" };
// one short true line about the move that is best for this cell (or its fallback)
function bjReason(cell, move) {
  const { row, up } = bjParse(cell), t = row.slice(1), n = Number(t), d = BJ_DEALER[up], plus = bjEV(cell)[move] > 0;
  if (move === "P") {
    if (t === "A") return "Two hands that each start with 11.";
    if (t === "8") return "8,8 is a weak 16. Split does better on average.";
    return plus ? "Split wins chips on average." : "Split loses less than one hand on average.";
  }
  if (move === "D") return plus ? "Good spot: bet more, take one card." : "Double loses less than other moves on average.";
  if (move === "H") {
    if (row[0] === "s") return "Soft " + t + ": one more card cannot bust you.";
    if (row[0] === "h" && n <= 11) return t + ": one more card cannot bust you.";
    if (row[0] === "h" && n <= 16) return "Dealer " + up + " makes 17 or more " + (100 - d[5]) + "% of the time.";
    return "Hit does better than Stand here on average.";
  }
  if (row[0] === "h" && n >= 17) return t + " is high. One more card busts " + BJ_BUST[n] + "%.";
  if (row[0] === "h" && n >= 12) return "Dealer " + up + " busts " + d[5] + "%. You bust " + BJ_BUST[n] + "% if you hit.";
  return "Stand beats a new card here on average.";
}

// ---- cards: practice (no chips, never touches the wallet)
const bjFreshDrill = () => ({ lvl: 1, run: 0, miss: 0, back: [], n: 0, ok: 0, h: null });
// all 2-card hands of a cell, as card values
function bjValues(row) {
  const t = row.slice(1), n = Number(t), out = [];
  if (row[0] === "p") { const v = t === "A" ? 1 : n; return [[v, v]]; }
  if (row[0] === "s") return [[1, n - 11]];
  for (let a = 2; a <= 10; a++) if (n - a > a && n - a <= 10) out.push([a, n - a]);
  return out.length ? out : [[n / 2, n / 2]];
}
const bjCardOf = (v, rng) => (v === 10 ? 9 + Math.floor(rng() * 4) : v - 1) + 13 * Math.floor(rng() * 4);
// cells that may be asked at a level: 1 hard, 2 soft, 3 pairs. Never a neutral one.
function bjAsk(lvl) {
  const rows = Object.keys(BJ_T).filter(r => r[0] === "hsp"[lvl - 1] && r !== "h4" && r !== "h20" && r !== "s12");
  const out = [];
  for (const r of rows) for (const u of ["2", "3", "4", "5", "6", "7", "8", "9", "10", "A"]) {
    const cell = r + "v" + u;
    if (!BJ_NEAR2.includes(cell)) out.push(cell);
  }
  return out;
}
function bjPick(drill, rng) {
  const q = bjCopy(drill) || bjFreshDrill(), pick = list => list[Math.floor(rng() * list.length)];
  q.n++;
  const i = q.back.findIndex(b => b[1] <= q.n);
  let cell, seen = [];
  if (i >= 0) { [cell, , seen] = q.back[i]; q.back.splice(i, 1); }
  else {
    const last = q.h && q.h.cell, waiting = q.back.map(b => b[0]);
    cell = pick(bjAsk(q.lvl).filter(c => c !== last && !waiting.includes(c)));
  }
  const { row, up } = bjParse(cell);
  let c;
  do { c = pick(bjValues(row)).map(v => bjCardOf(v, rng)); if (rng() < .5) c.reverse(); } while (c.some(x => seen.includes(x)));
  q.h = { c, up: bjCardOf(up === "A" ? 1 : Number(up), rng), cell, move: null };
  return q;
}
function bjAnswer(drill, move, rng) {
  const q = bjCopy(drill);
  if (!q || !q.h || q.h.move || !"HSDP".includes(move) || (move === "P" && q.h.cell[0] !== "p")) return { drill: q, ok: null };
  const cell = q.h.cell, { row, col } = bjParse(cell), best = BJ_T[row][col] === "d" ? "D" : BJ_T[row][col], ok = move === best;
  q.h.move = move;
  if (ok) { q.ok++; q.run++; q.miss = 0; if (q.run >= 5) { q.run = 0; q.lvl = Math.min(3, q.lvl + 1); } }
  else {
    q.miss++; q.run = 0; if (q.miss >= 2) { q.miss = 0; q.lvl = Math.max(1, q.lvl - 1); }
    q.back.push([cell, q.n + 4 + Math.floor(rng() * 3), q.h.c.slice()]);   // 3 to 5 other hands in between
    if (q.back.length > 8) q.back.shift();
  }
  return { drill: q, ok, best, cell };
}

// ---- cards: statistics. Not played = calendar days since the first one without a hand; today counts only once played.
function bjStats(wallet, now) {
  const zero = () => ({ won: 0, lost: 0, even: 0, none: 0 }), today = bjDay(now);
  const out = { today: null, week: zero(), all: { ...zero(), net: 0, bj: 0, pk: 0 }, acc: { good: 0, judged: 0, pct: null }, pkAcc: { good: 0, judged: 0, pct: null } };
  if (!wallet) return out;
  const w = bjCopy(wallet), day = w.day, days = w.days;
  if (day && day.hands) days.push([day.d, day.bj + day.pk, day.bj, day.pk]);
  const kind = net => net > 0 ? "won" : net < 0 ? "lost" : "even", all = out.all;
  for (const k of ["won", "lost", "even", "net", "bj", "pk"]) all[k] = w.old[k];
  for (const [d, net, b, p] of days) {
    all[kind(net)]++; all.net += net; all.bj += b; all.pk += p;
    const ago = bjDiff(d, today);
    if (ago === 0) out.today = net;
    if (ago >= 0 && ago < 7) out.week[kind(net)]++;
  }
  const playedToday = out.today !== null, span = Math.max(0, bjDiff(w.first, today) + (playedToday ? 1 : 0));
  const sum = x => x.won + x.lost + x.even;
  all.none = Math.max(0, span - sum(all));
  out.week.none = Math.max(0, Math.min(span, playedToday ? 7 : 6) - sum(out.week));
  const [good, judged] = w.acc;
  out.acc = { good, judged, pct: judged ? Math.round(100 * good / judged) : null };
  const [pg, pj] = w.pkAcc ?? [0, 0];
  out.pkAcc = { good: pg, judged: pj, pct: pj ? Math.round(100 * pg / pj) : null };
  return out;
}

// ---- poker
// Heads-up no-limit Texas Hold'em against one computer player, play chips. Same cards as Blackjack (rank c % 13, 0 = ace,
// suit c / 13), one deck. All functions are pure: state is plain JSON, time and rng come in. Seat 0 = he, 1 = computer.
const PK_SB = 10, PK_BB = 20, PK_N = [0, 3, 4, 5], PK_SAMPLES = 500, PK_LOG = 12;
const PK_PAIRS = [];
for (let a = 0; a < 52; a++) for (let b = a + 1; b < 52; b++) PK_PAIRS.push([a, b]);
const pkRank = c => c % 13 || 13;                        // 1 = two ... 13 = ace
const pkIdx = two => two[0] < two[1] ? two[0] * 52 + two[1] : two[1] * 52 + two[0];
function pkOpen(pk) { return !!pk && !pk.over; }

// ---- poker: hand value. category * 2^20 + up to 5 ranks of 4 bits (2..14, ace 14)
const pkCnt = [], pkSuitN = [], pkSuitM = [];
// highest card of a straight in a rank mask (bit v = rank v, the ace also counts as 1), 0 = none
function pkStraight(m) {
  m |= (m >>> 13) & 2;
  let x = m & (m >>> 1) & (m >>> 2) & (m >>> 3) & (m >>> 4), hi = 0;
  while (x) { hi++; x >>>= 1; }
  return hi ? hi + 3 : 0;
}
function pkPack(cat, ranks) {
  let v = cat;
  for (let i = 0; i < 5; i++) v = v * 16 + (ranks[i] || 0);
  return v;
}
function pkTop(mask, n, out) {
  for (let v = 14; v >= 2 && n; v--) if (mask >>> v & 1) { out.push(v); n--; }
  return out;
}
function pkValue(cards) {
  for (let v = 0; v < 15; v++) pkCnt[v] = 0;
  for (let s = 0; s < 4; s++) pkSuitN[s] = pkSuitM[s] = 0;
  let mask = 0;
  for (let i = 0; i < cards.length; i++) {
    const c = cards[i], r = c % 13, v = r ? r + 1 : 14, s = (c - r) / 13;
    pkCnt[v]++; pkSuitN[s]++; pkSuitM[s] |= 1 << v; mask |= 1 << v;
  }
  let flush = 0;
  for (let s = 0; s < 4; s++) if (pkSuitN[s] >= 5) flush = pkSuitM[s];
  if (flush) { const hi = pkStraight(flush); if (hi) return pkPack(8, [hi]); }
  let quad = 0, t = 0, t2 = 0, p = 0, p2 = 0;
  for (let v = 14; v >= 2; v--) {
    const n = pkCnt[v];
    if (n === 4) quad = v;
    else if (n === 3) { if (t) t2 = v; else t = v; }
    else if (n === 2) { if (!p) p = v; else if (!p2) p2 = v; }
  }
  if (quad) return pkPack(7, pkTop(mask & ~(1 << quad), 1, [quad]));
  if (t && (t2 || p)) return pkPack(6, [t, Math.max(t2, p)]);
  if (flush) return pkPack(5, pkTop(flush, 5, []));
  const st = pkStraight(mask);
  if (st) return pkPack(4, [st]);
  if (t) return pkPack(3, pkTop(mask & ~(1 << t), 2, [t]));
  if (p2) return pkPack(2, pkTop(mask & ~(1 << p) & ~(1 << p2), 1, [p, p2]));
  if (p) return pkPack(1, pkTop(mask & ~(1 << p), 3, [p]));
  return pkPack(0, pkTop(mask, 5, []));
}
const pkCat = value => value >>> 20;
// the 5 cards of 5 to 7 that make the hand
function pkBest(cards) {
  if (cards.length <= 5) return cards.slice();
  let best = null, top = -1;
  const drop = (list, n) => {
    if (list.length === 5) { const v = pkValue(list); if (v > top) { top = v; best = list; } return; }
    for (let i = n; i < list.length; i++) drop(list.slice(0, i).concat(list.slice(i + 1)), i);
  };
  drop(cards, 0);
  return best;
}
const PK_WORD = ["", "", "2", "3", "4", "5", "6", "7", "8", "9", "10", "Jack", "Queen", "King", "Ace"];
function pkName(cards) {
  const v = pkValue(cards), cat = pkCat(v), a = v >>> 16 & 15, b = v >>> 12 & 15, A = PK_WORD[a], many = x => PK_WORD[x] + "s";
  if (cat === 0) return A + " high";
  if (cat === 1) return "Pair of " + many(a);
  if (cat === 2) return "Two pair, " + many(a) + " and " + many(b);
  if (cat === 3) return "Three of a kind, " + many(a);
  if (cat === 4) return A + "-high straight";
  if (cat === 5) return A + "-high flush";
  if (cat === 6) return "Full house, " + many(a) + " full of " + many(b);
  if (cat === 7) return "Four of a kind, " + many(a);
  return a === 14 ? "Royal flush" : A + "-high straight flush";
}

// ---- poker: strength q of 2 cards, 0 to 1
const PK_SCORE = [0, 0, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7, 8, 10];
function pkScore(two) {
  const x = pkRank(two[0]) + 1, y = pkRank(two[1]) + 1, hi = Math.max(x, y), lo = Math.min(x, y);
  let s = PK_SCORE[hi];
  if (hi === lo) return Math.max(5, 2 * s);
  if (Math.floor(two[0] / 13) === Math.floor(two[1] / 13)) s += 2;
  const gap = hi - lo - 1;
  s -= [0, 1, 2, 4][gap] ?? 5;
  if (gap <= 1 && hi < 12) s += 1;
  return s;
}
// share of the values that are lower, plus half of the equal ones
function pkShare(sorted, v) {
  const at = x => { let lo = 0, hi = sorted.length; while (lo < hi) { const m = (lo + hi) >> 1; if (sorted[m] < x) lo = m + 1; else hi = m; } return lo; };
  const a = at(v);
  let b = a;
  while (b < sorted.length && sorted[b] === v) b++;
  return (a + b) / 2 / sorted.length;
}
function pkBonus(a, b, board) {
  const flop = board.length === 3, sa = Math.floor(a / 13), sb = Math.floor(b / 13);
  let mask = 1 << (pkRank(a) + 1) | 1 << (pkRank(b) + 1), na = 1, nb = 1;
  if (sa === sb) na = nb = 2;
  for (const c of board) {
    mask |= 1 << (pkRank(c) + 1);
    const s = Math.floor(c / 13);
    if (s === sa) na++;
    if (s === sb) nb++;
  }
  let bonus = na === 4 || nb === 4 ? flop ? .15 : .08 : 0, ranks = 0;
  for (let r = 2; r <= 14; r++) if (!(mask >>> r & 1) && pkStraight(mask | 1 << r)) ranks++;
  if (ranks >= 2) bonus = Math.max(bonus, flop ? .12 : .06);
  return bonus;
}
// q of every combo on one board (index a * 52 + b, a < b), computed once per board
const PK_CACHE = new Map();
function pkTable(board) {
  const key = board.slice().sort((a, b) => a - b).join();
  let q = PK_CACHE.get(key);
  if (q) return q;
  const list = board.length ? PK_PAIRS.filter(p => !board.includes(p[0]) && !board.includes(p[1])) : PK_PAIRS;
  const vals = new Float64Array(list.length), hand = [0, 0, ...board];
  for (let i = 0; i < list.length; i++) {
    hand[0] = list[i][0]; hand[1] = list[i][1];
    vals[i] = board.length ? pkValue(hand) : pkScore(list[i]);
  }
  const sorted = vals.slice().sort(), draws = board.length === 3 || board.length === 4;
  q = new Float64Array(52 * 52);
  for (let i = 0; i < list.length; i++) {
    const [a, b] = list[i];
    let p = pkShare(sorted, vals[i]);
    if (draws && pkCat(vals[i]) <= 3) p = Math.min(1, p + pkBonus(a, b, board));
    q[a * 52 + b] = p;
  }
  if (PK_CACHE.size >= 8) PK_CACHE.clear();
  PK_CACHE.set(key, q);
  return q;
}
const pkQ = (two, board) => pkTable(board)[pkIdx(two)];

// ---- poker: the computer. Only its own 2 cards and the public betting come in
function pkProb(q, pub) {
  const { board, P, c, raises, left } = pub, pre = !board.length, can = left > c;
  const out = (f, call, r) => ({ f, c: call, r });
  const open = r => can ? out(0, 1 - r, r) : out(0, 1, 0);
  if (c === 0) return pre ? open(q >= .8 ? .9 : q >= .6 ? .4 : .05) : open(q >= .8 ? .85 : q >= .6 ? .5 : q >= .25 ? .1 : .25);
  if (pre && raises === 0 && c === PK_SB) {
    const [f, call, r] = q >= .7 ? [0, .15, .85] : q >= .4 ? [0, .4, .6] : q >= .15 ? [0, .7, .3] : [.8, .1, .1];
    return can ? out(f, call, r) : out(f, call + r, 0);
  }
  const need = c / (P + c), o = c / (P - c);
  const t = .2 + .9 * need + .2 * Math.min(1, Math.max(0, (o - 1.5) / 6)), r = Math.max(t, Math.min(.93, t + .3));
  const [f, call, up] = q >= r ? [0, .3, .7] : q >= t ? [0, .93, .07] : q >= t - .1 ? [.6, .4, 0] : [.92, 0, .08];
  if (can && raises < 3) return out(f, call, up);
  return q >= t ? out(f, call + up, 0) : out(f + up, call, 0);
}
const pkPolicy = (two, pub) => pkProb(pkQ(two, pub.board), pub);

// ---- poker: betting
function pkSpot(g, who) {
  const mine = g.bets[who], bet = Math.max(g.bets[0], g.bets[1]);
  return { mine, bet, c: bet - mine, left: g.S - g.put[who], P: g.put[0] + g.put[1] };
}
// moves of one seat: add = chips that go in now, to = its street bet afterwards
function pkOptions(g, who) {
  const { mine, bet, c, left, P } = pkSpot(g, who), out = [];
  if (c > 0) out.push({ m: "F", add: 0, to: mine });
  out.push({ m: "C", add: Math.min(c, left), to: mine + Math.min(c, left) });
  if (g.S === g.put[1 - who]) return out;
  let half = null;
  for (const [m, f] of [["H", .5], ["T", 1]]) {
    const to = bet + Math.max(g.mr, Math.ceil(f * (P + c) / 10) * 10);
    if (to - mine < left && to !== half) out.push({ m, add: to - mine, to });
    if (m === "H") half = to;
  }
  if (left > c) out.push({ m: "A", add: left, to: mine + left });
  return out;
}
const pkMoves = pk => pkOpen(pk) ? pkOptions(pk, 0) : [];
function pkCard(used, rng) {
  let c;
  do c = Math.floor(rng() * 52); while (used.includes(c));
  used.push(c);
  return c;
}
const pkBoardTo = (g, n, rng) => { const used = g.me.concat(g.op, g.bd); while (g.bd.length < n) g.bd.push(pkCard(used, rng)); };
function pkEnd(w, g, end, back, now) {
  g.over = true; g.end = end; g.net = back - g.put[0];
  if (g.d < bjDay(now)) g.late = true;
  w.day.chips += back; w.day.pk += g.net; w.day.hands++;
}
function pkApply(w, g, who, o, now) {
  const P = g.put[0] + g.put[1], bet = Math.max(g.bets[0], g.bets[1]);
  if (o.m === "F") return pkEnd(w, g, who ? "cfold" : "fold", who ? P : 0, now);
  g.put[who] += o.add; g.bets[who] += o.add; g.acted[who] = true;
  if (!who) w.day.chips -= o.add;
  if (o.m !== "C") { g.mr = o.to - bet; g.rz++; }
}
function pkThink(w, g, now, rng) {
  const s = pkSpot(g, 1), list = pkOptions(g, 1), find = m => list.find(o => o.m === m);
  const p = pkPolicy(g.op, { board: g.bd, P: s.P, c: s.c, raises: g.rz, left: s.left });
  const u = rng(), cls = u < p.f ? "f" : u < p.f + p.c ? "c" : "r";
  g.seen.push([g.st, s.P, s.c, g.rz, s.left, cls]);
  let o;
  if (cls === "r") { const half = rng() < .7; o = find(half ? "H" : "T") || find(half ? "T" : "H") || find("A"); }
  else o = find(cls === "f" ? "F" : "C");
  g.say = o.m === "F" ? "F" : o.m === "C" ? o.add ? "C" + o.add : "K" : (o.m === "A" ? "A" : "R") + o.to;
  pkApply(w, g, 1, o, now);
}
// goes on until it is his turn or the hand is over
function pkRun(w, g, turn, now, rng) {
  while (!g.over) {
    const allIn = [g.put[0] === g.S, g.put[1] === g.S];
    if (g.bets[0] === g.bets[1] && (g.acted[0] || allIn[0]) && (g.acted[1] || allIn[1])) {
      if (g.st === 3 || allIn[0] || allIn[1]) {
        g.st = 3; pkBoardTo(g, 5, rng);
        const mine = pkValue(g.me.concat(g.bd)), its = pkValue(g.op.concat(g.bd)), P = g.put[0] + g.put[1];
        pkEnd(w, g, "show", mine > its ? P : mine === its ? P / 2 : 0, now);
      } else {
        g.st++; pkBoardTo(g, PK_N[g.st], rng);
        g.bets = [0, 0]; g.mr = PK_BB; g.rz = 0; g.acted = [false, false]; turn = g.btn ? 1 : 0;
      }
    } else if (turn) { pkThink(w, g, now, rng); turn = 0; }
    else return;
  }
}
function pkDeal(wallet, bj, pk, now, rng) {
  const r = bjRoll(wallet, bj, now, pk), w = r.wallet;
  if (pkOpen(pk) || bjOpen(r.bj) || !w || !w.day || w.day.d !== bjDay(now) || w.day.chips < PK_BB) return { wallet: w, pk: bjCopy(pk), ok: false };
  const used = [], btn = pk ? !pk.btn : true, S = w.day.chips;
  const me = [pkCard(used, rng), pkCard(used, rng)], op = [pkCard(used, rng), pkCard(used, rng)];
  const blind = btn ? [PK_SB, PK_BB] : [PK_BB, PK_SB];
  const g = { d: w.day.d, S, btn, me, op, bd: [], st: 0, bets: blind.slice(), put: blind.slice(), mr: PK_BB, rz: 0,
    acted: [false, false], seen: [], log: [], say: null, over: false, net: 0, end: null, late: false };
  w.day.chips -= g.put[0];
  pkRun(w, g, btn ? 0 : 1, now, rng);
  return { wallet: bjRoll(w, r.bj, now, g).wallet, pk: g, ok: true };
}
// right, wrong or null (not judged); N is null when there was nothing to call
function pkJudge(move, E, N) {
  if (N === null) return null;
  if (E - N >= 10) return move !== "F";
  if (E - N <= -10) return move === "F" ? true : move === "C" ? false : null;
  return null;
}
function pkMove(wallet, pk, move, now, rng, bj) {
  const o = wallet && wallet.day && pkMoves(pk).find(x => x.m === move);
  if (!o) return { wallet: bjRoll(wallet, bj, now, pk).wallet, pk: bjCopy(pk), ok: false };
  const w = bjCopy(wallet), g = bjCopy(pk), s = pkSpot(g, 0);
  const E = Math.round(100 * pkEquity(g, rng, PK_SAMPLES)), N = s.c ? Math.round(100 * s.c / (s.P + s.c)) : null;
  const ok = pkJudge(move, E, N);
  g.log = g.log.concat([[g.st, move, E, N, ok]]).slice(-PK_LOG);
  if (ok !== null) { const a = w.pkAcc ?? [0, 0]; w.pkAcc = [a[0] + (ok ? 1 : 0), a[1] + 1]; }
  g.say = null;
  pkApply(w, g, 0, o, now);
  pkRun(w, g, 1, now, rng);
  return { wallet: bjRoll(w, bj, now, g).wallet, pk: g, ok: true };
}

// ---- poker: his chance. The computer's hand is weighted by how likely it was to play as it did
// river: exact. Before it: `samples` run-outs, an estimate. Uses 1 + missing cards random numbers per sample
function pkEquity(pk, rng, samples = PK_SAMPLES) {
  const { me, bd } = pk, dead = me.concat(bd);
  const list = PK_PAIRS.filter(p => !dead.includes(p[0]) && !dead.includes(p[1])), w = new Float64Array(list.length).fill(1);
  for (const [st, P, c, raises, left, cls] of pk.seen) {
    const board = bd.slice(0, PK_N[st]), table = pkTable(board), pub = { board, P, c, raises, left };
    for (let i = 0; i < list.length; i++) if (w[i]) w[i] *= pkProb(table[list[i][0] * 52 + list[i][1]], pub)[cls];
  }
  let total = 0;
  for (let i = 0; i < list.length; i++) total += w[i];
  if (!total) { w.fill(1); total = list.length; }
  const mine = [...me, ...bd], its = [0, 0, ...bd];
  const score = (a, b) => a > b ? 1 : a === b ? .5 : 0;
  let sum = 0;
  if (bd.length === 5) {
    const v = pkValue(mine);
    for (let i = 0; i < list.length; i++) if (w[i]) { its[0] = list[i][0]; its[1] = list[i][1]; sum += w[i] * score(v, pkValue(its)); }
    return sum / total;
  }
  const cum = new Float64Array(list.length), rest = [], miss = 5 - bd.length;
  for (let i = 0, x = 0; i < list.length; i++) cum[i] = x += w[i];
  for (let c = 0; c < 52; c++) if (!dead.includes(c)) rest.push(c);
  for (let n = 0; n < samples; n++) {
    const u = rng() * total;
    let lo = 0, hi = list.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] > u) hi = m; else lo = m + 1; }
    const [a, b] = list[lo], skip = [rest.indexOf(a), rest.indexOf(b)];
    its.length = 2 + bd.length; mine.length = 2 + bd.length; its[0] = a; its[1] = b;
    for (let k = 0; k < miss; k++) {
      let j = Math.floor(rng() * (rest.length - skip.length)), at = 0;
      while (at < skip.length && j >= skip[at]) { j++; at++; }
      skip.splice(at, 0, j);
      mine.push(rest[j]); its.push(rest[j]);
    }
    sum += score(pkValue(mine), pkValue(its));
  }
  return sum / samples;
}

// ---- poker: practice (no chips, never touches the wallet). Level 1 which hand wins, 2 call or fold, 3 raise or fold
const PK_CHART = {
  UTG: "44+ A3s+ K7s+ Q9s+ J9s+ T8s+ 98s 76s AJo+ KQo",
  CO: "22+ A2s+ K4s+ Q6s+ J8s+ T7s+ 97s+ 86s+ 75s+ 65s 54s A9o+ KTo+ QTo+ JTo",
  BTN: "22+ A2s+ K2s+ Q2s+ J4s+ T6s+ 96s+ 85s+ 74s+ 64s+ 53s+ 43s A5o+ K8o+ Q9o+ J9o+ T9o 98o",
  SB: "22+ A2s+ K4s+ Q6s+ J7s+ T7s+ 96s+ 86s+ 76s 65s 54s A5o+ K9o+ QTo+ JTo",
};
const PK_POS = ["UTG", "CO", "BTN", "SB"], PK_R = "23456789TJQKA";      // PK_R index + 2 = rank
const PK_X = [60, 80, 100, 120, 160, 200], PK_BET = { q: .25, h: .5, p: 1 };
const pkHand = (hi, lo, s) => PK_R[hi - 2] + PK_R[lo - 2] + (hi === lo ? "" : s);
const PK_RANGE = {};
// {in, out, near}: hands of a position that may be asked. Border hands are in none of them
function pkRange(pos) {
  if (PK_RANGE[pos]) return PK_RANGE[pos];
  const has = new Set();
  for (const t of PK_CHART[pos].split(" ")) {
    const plus = t.endsWith("+"), hi = PK_R.indexOf(t[0]) + 2, lo = PK_R.indexOf(t[1]) + 2, s = hi === lo ? "" : t[2];
    if (hi === lo) for (let p = lo; p <= (plus ? 14 : lo); p++) has.add(pkHand(p, p, ""));
    else for (let k = lo; k <= (plus ? hi - 1 : lo); k++) has.add(pkHand(hi, k, s));
  }
  const groups = [[]];
  for (let p = 2; p <= 14; p++) groups[0].push([p, p, ""]);
  for (let hi = 3; hi <= 14; hi++) for (const s of ["s", "o"]) { const g = []; for (let k = 2; k < hi; k++) g.push([hi, k, s]); groups.push(g); }
  const out = { in: [], out: [], near: [] }, is = (h, k, s) => has.has(pkHand(h, k, s));
  for (const g of groups) {                                             // each group from low to high
    const low = g.find(x => is(...x)), high = g.filter(x => !is(...x)).pop();
    for (const x of g) {
      if (x === low || x === high) continue;
      const [h, k, s] = x, hand = pkHand(h, k, s);
      if (has.has(hand)) { out.in.push(hand); continue; }
      out.out.push(hand);
      if ([1, 2, 3].some(d => h === k ? h + d <= 14 && is(h + d, k + d, s) : (k + d < h && is(h, k + d, s)) || (h + d <= 14 && is(h + d, k, s)))) out.near.push(hand);
    }
  }
  out.has = has;
  return PK_RANGE[pos] = out;
}
// rivers of the 44 that he wins and ties, both hands open on the turn
function pkRivers(me, op, bd) {
  const a = [...me, ...bd, 0], b = [...op, ...bd, 0], out = { win: 0, tie: 0 };
  for (let c = 0; c < 52; c++) {
    if (me.includes(c) || op.includes(c) || bd.includes(c)) continue;
    a[6] = b[6] = c;
    const x = pkValue(a), y = pkValue(b);
    if (x > y) out.win++; else if (x === y) out.tie++;
  }
  return out;
}
const pkBetOf = (X, kind) => Math.ceil(X * PK_BET[kind] / 10) * 10;
const pkPickOne = (list, rng) => list[Math.floor(rng() * list.length)];
// a question for a cell; `seen` = hole cards of the missed one, not used again
function pkAsk(cell, seen, rng) {
  if (cell.includes("@")) {
    const [hand, pos] = cell.split("@"), hi = PK_R.indexOf(hand[0]), lo = PK_R.indexOf(hand[1]);
    const card = (r, s) => (r === 12 ? 0 : r + 1) + 13 * s;
    let c;
    do {
      const s = Math.floor(rng() * 4), s2 = hand[2] === "s" ? s : (s + 1 + Math.floor(rng() * 3)) % 4;
      c = [card(hi, s), card(lo, s2)];
    } while (c.some(x => seen.includes(x)));
    return { c, pos, cell, move: null };
  }
  for (;;) {
    const used = seen.slice(), deal = n => { const out = []; while (out.length < n) out.push(pkCard(used, rng)); return out; };
    if (cell[0] === "w") {
      const bd = deal(5), a = deal(2), b = deal(2), x = pkValue([...a, ...bd]), y = pkValue([...b, ...bd]);
      if (x !== y && pkCat(Math.max(x, y)) === +cell[1] && pkCat(Math.min(x, y)) === +cell[3]) return { a, b, bd, cell, move: null };
      continue;
    }
    const bd = deal(4), me = deal(2), op = deal(2);
    if (pkValue([...me, ...bd]) >= pkValue([...op, ...bd])) continue;
    const X = pkPickOne(PK_X, rng), B = pkBetOf(X, cell[1]), need = 100 * B / (X + 2 * B), { win, tie } = pkRivers(me, op, bd);
    const have = 100 * win / 44;
    if (!tie && Math.abs(have - need) >= 5 && (have > need) === (cell[0] === "c")) return { me, op, bd, X, B, W: win, cell, move: null };
  }
}
function pkCell(lvl, skip, rng) {
  for (;;) {
    let cell;
    if (lvl === 1) {
      const w = 1 + Math.floor(rng() * 6), min = w === 6 ? 1 : 0;       // a full house never meets "high card"
      cell = "w" + w + "l" + (rng() < .35 ? w : min + Math.floor(rng() * (w - min)));
    } else if (lvl === 2) {
      let side = rng() < .5 ? "c" : "f", kinds = ["q", "h", "p"].filter(k => !skip.includes(side + k));
      if (!kinds.length) { side = side === "c" ? "f" : "c"; kinds = ["q", "h", "p"].filter(k => !skip.includes(side + k)); }
      cell = side + pkPickOne(kinds, rng);
    } else {
      const raise = rng() < .5, pos = pkPickOne(PK_POS, rng), r = pkRange(pos);
      cell = pkPickOne(raise ? r.in : rng() < .8 ? r.near : r.out, rng) + "@" + pos;
    }
    if (!skip.includes(cell)) return cell;
  }
}
const pkFreshDrill = () => ({ lvl: 1, run: 0, miss: 0, n: 0, ok: 0, back: [], h: null });
function pkPick(drill, rng) {
  const q = bjCopy(drill) || pkFreshDrill();
  q.n++;
  const i = q.back.findIndex(b => b[1] <= q.n);
  let cell, seen = [];
  if (i >= 0) { [cell, , seen] = q.back[i]; q.back.splice(i, 1); }
  else cell = pkCell(q.lvl, q.back.map(b => b[0]).concat(q.h ? q.h.cell : []), rng);
  q.h = pkAsk(cell, seen, rng);
  return q;
}
// moves: level 1 "1" / "2" (the hand a / b), level 2 "C" / "F", level 3 "R" / "F"
function pkAnswer(drill, move, rng) {
  const q = bjCopy(drill), h = q && q.h;
  const can = !h ? [] : h.cell.includes("@") ? ["R", "F"] : h.cell[0] === "w" ? ["1", "2"] : ["C", "F"];
  if (!h || h.move || !can.includes(move)) return { drill: q, ok: null };
  let best;
  if (can[0] === "R") { const [hand, pos] = h.cell.split("@"); best = pkRange(pos).has.has(hand) ? "R" : "F"; }
  else if (can[0] === "1") best = pkValue([...h.a, ...h.bd]) > pkValue([...h.b, ...h.bd]) ? "1" : "2";
  else best = h.cell[0] === "c" ? "C" : "F";
  const ok = move === best;
  h.move = move;
  if (ok) { q.ok++; q.run++; q.miss = 0; if (q.run >= 5) { q.run = 0; q.lvl = Math.min(3, q.lvl + 1); } }
  else {
    q.miss++; q.run = 0; if (q.miss >= 2) { q.miss = 0; q.lvl = Math.max(1, q.lvl - 1); }
    // 3 to 5 other questions in between, never two spots due at the same one
    const free = [4, 5, 6].map(d => q.n + d).filter(due => !q.back.some(b => b[1] === due));
    q.back.push([h.cell, pkPickOne(free, rng), h.c || (h.a ? h.a.concat(h.b) : h.me.concat(h.op))]);
    if (q.back.length > 8) q.back.shift();
  }
  return { drill: q, ok, best, cell: h.cell };
}

// ---- drawing
// prop sets used in many places
const ONE = { font: 13, lineLimit: 1 },
  SEMI = { font: 13, weight: "semibold" },
  LEFT = { maxWidth: "infinity", frameAlign: "leading" },
  TILE = { background: "#FFFFFF2E", cornerRadius: 8 },
  COL = { align: "leading", spacing: 4 },
  BIG = { font: 15, weight: "semibold" },
  MONO = { lineLimit: 1, minScale: .7 };
const Z = ["Z"];
const base = [["M", .2, .92], ["L", .2, .8], ["L", .8, .8], ["L", .8, .92], Z];
const SHAPE = {
  P: [["M", .5, .2], ["A", .5, .35, .15, -90, 270], Z, ["M", .4, .48], ["L", .6, .48], ["L", .72, .8], ["L", .28, .8], Z, ...base],
  R: [["M", .22, .12], ["L", .36, .12], ["L", .36, .24], ["L", .43, .24], ["L", .43, .12], ["L", .57, .12], ["L", .57, .24], ["L", .64, .24], ["L", .64, .12], ["L", .78, .12], ["L", .78, .4], ["L", .68, .44], ["L", .72, .8], ["L", .28, .8], ["L", .32, .44], ["L", .22, .4], Z, ...base],
  N: [["M", .3, .8], ["Q", .3, .62, .52, .46], ["L", .2, .56], ["L", .12, .42], ["L", .42, .2], ["L", .46, .08], ["L", .58, .18], ["Q", .88, .34, .76, .8], Z, ...base],
  B: [["M", .5, .06], ["Q", .84, .34, .66, .62], ["L", .34, .62], ["Q", .16, .34, .5, .06], Z, ["M", .34, .66], ["L", .66, .66], ["L", .72, .8], ["L", .28, .8], Z, ...base],
  Q: [["M", .24, .8], ["L", .08, .2], ["L", .32, .48], ["L", .5, .08], ["L", .68, .48], ["L", .92, .2], ["L", .76, .8], Z, ...base],
  K: [["M", .43, .04], ["L", .57, .04], ["L", .57, .14], ["L", .68, .14], ["L", .68, .27], ["L", .57, .27], ["L", .57, .38], ["Q", .98, .26, .9, .52], ["L", .72, .8], ["L", .28, .8], ["L", .1, .52], ["Q", .02, .26, .43, .38], ["L", .43, .27], ["L", .32, .27], ["L", .32, .14], ["L", .43, .14], Z, ...base],
};
const NAMES = { P: "pawn", N: "knight", B: "bishop", R: "rook", Q: "queen", K: "king" };
const YELLOW = "#FFD54A";

// White = pale body with a white outline, black = solid: they still differ with all color taken away
function pieceNodes(p, n) {
  const d = SHAPE[p.toUpperCase()], o = { d, width: n, height: n };
  if (isW(p)) return [Path({ ...o, fill: "#FFFFFF73" }), Path({ ...o, stroke: "#FFFFFF", lineWidth: Math.max(1, n / 18) })];
  return [Path({ ...o, fill: "#000000" })];
}
function cell(ctx, s, g, i, n, tap) {
  const p = g.b[i], light = ((i >> 3) + (i & 7)) % 2 === 0;
  const target = s.targets.find(t => t[0] === i);
  const cand = !s.over && s.cands[s.pick];
  const arrow = cand && (!tap || (s.hint && s.sel === null));
  const from = s.sel === i || (arrow && cand[0] === i), to = arrow && cand[1] === i;
  const lastHit = s.last && s.last.includes(i);
  const check = (p === "K" || p === "k") && inCheck(g, p === "K");
  const kids = [Rectangle({ fill: light ? "#FFFFFF57" : "#FFFFFF24", width: n, height: n })];
  if (lastHit) kids.push(Rectangle({ fill: "#FFD54A59", width: n, height: n }));
  if (from) kids.push(Rectangle({ stroke: YELLOW, lineWidth: 3, width: n - 3, height: n - 3 }));
  if (to) kids.push(Circle({ stroke: YELLOW, lineWidth: 3, width: n - 3, height: n - 3 }));
  if (check) kids.push(Circle({ stroke: "#FF6B5E", lineWidth: 3, width: n - 2, height: n - 2 }));
  if (p !== ".") kids.push(...pieceNodes(p, Math.round(n * .82)));
  if (target) {
    // dot: safe. triangle: you would lose the piece there. A capture gets a ring as well
    if (p !== ".") kids.push(Circle({ stroke: target[1] ? "#FF8A75" : YELLOW, lineWidth: 3, width: n - 2, height: n - 2 }));
    else if (target[1]) kids.push(Path({ d: [["M", .5, 0], ["L", 1, .9], ["L", 0, .9], Z], fill: "#FF8A75", width: n * .4, height: n * .4 }));
    else kids.push(Circle({ fill: YELLOW, width: n * .32, height: n * .32 }));
  }
  const node = ZStack({ width: n, height: n }, ...kids);
  if (!tap) return node;
  const what = p === "." ? "Empty square" : (isW(p) ? "White " : "Black ") + NAMES[p.toUpperCase()];
  return Button({ action: "tap", args: { i }, style: "plain",
    label: `${what}, row ${8 - (i >> 3)}, column ${(i & 7) + 1}${s.sel === i ? ", selected" : ""}${target ? ", can move here" : ""}` }, node);
}
function board(ctx, n, tap) {
  const s = ctx.state, g = parse(s.fen);
  const rows = [0, 1, 2, 3, 4, 5, 6, 7].map(r => HStack({ spacing: 0 }, [0, 1, 2, 3, 4, 5, 6, 7].map(f => cell(ctx, s, g, r * 8 + f, n, tap))));
  return tap ? VStack({ spacing: 0 }, rows) : ZStack({ label: "Board. " + status(s) }, VStack({ spacing: 0 }, rows));
}
// Material: the points each side still has on the board
function points(s) {
  const b = parse(s.fen).b, sum = white => b.reduce((t, p) => t + (own(p, white) ? VAL[p.toUpperCase()] / 100 : 0), 0);
  const you = Math.round(sum(true)), them = Math.round(sum(false));
  return { you, them, text: you === them ? "Even material" : you > them ? `You lead by ${you - them}` : `You trail by ${them - you}` };
}
const END = { won: "Checkmate. You win", lost: "Checkmate. You lose", stalemate: "Stalemate. Draw", draw: "Draw" };
// one word for the small size
const END_WORD = { won: "Win", lost: "Lose", stalemate: "Draw", draw: "Draw" };
function status(s) {
  if (s.over) return END[s.over];
  const g = parse(s.fen);
  if (inCheck(g, true)) return "Check! Your move";
  return s.sel === null ? "Your move (White)" : "Tap a target square";
}
// face: props of the icon that differ (yellow, dim)
const icon = (name, action, label, off, args, face) => Button({ action, ...(args && { args }), style: "plain", label, hidden: off },
  Icon(name, { font: 18, weight: "bold", width: 32, height: 32, ...TILE, ...face }));
// every game: the grid button and the game's name at the top left
const gameBar = name => [icon("squares-four", "bjGame", "All games", false, { to: "menu" }),
  Text(name, { font: 17, weight: "semibold", lineLimit: 1, accentable: true })];
const title = (s, font) => Text(status(s), { font, weight: "semibold", ...MONO, ...LEFT, accentable: true });
const canUndo = s => s.hist.length > 0 || s.prev !== null;
function go(s) {
  if (s.over) return Button({ action: "newGame", style: "plain" },
    Text("New game", { ...BIG, color: "#10241D", maxWidth: "infinity", height: 36, background: YELLOW, cornerRadius: 10 }));
  return Button({ action: "playPick", style: "plain", label: "Play the move with the yellow ring" },
    Text("Play this move", { ...BIG, color: "#10241D", ...MONO, maxWidth: "infinity", height: 36, background: YELLOW, cornerRadius: 10 }));
}
const root = { fullBleed: true, maxWidth: "infinity", maxHeight: "infinity", containerBackground: "#1E3A30", color: "#FFFFFF", tint: YELLOW, design: "rounded" };

function large(ctx) {
  const s = ctx.state, w = ctx.width - 32, n = Math.min(Math.floor(w / 8), Math.floor((ctx.height - 84) / 8));
  return VStack({ ...root, spacing: 1 },
    HStack({ spacing: 8, width: w, height: 32 }, gameBar("Chess"), Spacer({ minLength: 0 }),
      icon("lightbulb", "hint", "Hint", !!s.over),
      icon("arrow-bend-up-left", "undo", "Undo move", !canUndo(s)),
      icon("arrow-counter-clockwise", "newGame", "New game")),
    Text(`${status(s)} · Move ${parse(s.fen).n}`, { font: 17, weight: "semibold", ...MONO, padding: { leading: 4 }, width: w, height: 20, frameAlign: "leading", accentable: true }),
    board(ctx, n, true));
}
function medium(ctx) {
  const s = ctx.state;
  return HStack({ ...root, spacing: 14 },
    board(ctx, 17, false),
    VStack({ align: "leading", spacing: 8, width: ctx.width - 182 },
      title(s, 20),
      Progress({ value: points(s).you, total: points(s).you + points(s).them, label: "Your points against the rival's" }),
      go(s),
      HStack({ spacing: 8 },
        icon("shuffle", "other", "Show another move", !!s.over),
        icon("arrow-bend-up-left", "undo", "Undo move", !canUndo(s)),
        icon("arrow-counter-clockwise", "newGame", "New game"))));
}
function small(ctx) {
  const s = ctx.state, gold = { ...SEMI, color: "#10241D", width: 50, height: 32, background: YELLOW, cornerRadius: 8 };
  // no room for a fourth button: a tap on the little board shows another move
  return VStack({ ...root, spacing: 2 },
    s.over ? board(ctx, 12, false) : Button({ action: "other", style: "plain", label: "Show another move, ring " + (s.pick + 1) }, board(ctx, 12, false)),
    HStack({ spacing: 8, width: 130, height: 32 },
      s.over ? Text(END_WORD[s.over], { ...gold, color: "#FFFFFF", background: "clear", ...MONO })
        : Button({ action: "playPick", style: "plain", label: "Play the move with the yellow ring" }, Text("Play", gold)),
      icon("arrow-bend-up-left", "undo", "Undo move", !canUndo(s)),
      icon("arrow-counter-clockwise", "newGame", "New game")));
}

// ---- drawing: Blackjack. Play chips only
const BJ_INK = "#10241D", BJ_SUITS = ["spade", "heart", "diamond", "club"], BJ_SUIT_TH = ["spades", "hearts", "diamonds", "clubs"];
const BJ_LEVELS = ["Hard hands", "Soft hands", "Pairs"], BJ_OUT = "No chips left today. New chips tomorrow.";
const BJ_RULES = ["6 decks, shuffled every hand", "Dealer stands on all 17s", "Blackjack pays 3:2", "Double on first 2 cards. Split once.", "Split aces get one card each"];
const bjNum = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
const bjSign = n => (n > 0 ? "+" : "") + bjNum(n);
// names one decision of one hand, so that a second tap on an old picture does nothing
const bjStamp = s => s.wallet && s.wallet.day && s.bj ? s.wallet.day.hands + "." + s.bj.log.length : null;
const bjSay = (text, o) => Text(text, { font: 13, lineLimit: 2, minScale: .8, ...o });

// the right end of the top line: today's chips and the statistics button
function bjRight(s, wallet) {
  const stats = s.bjView === "stats";
  return [wallet && wallet.day ? Text(`${bjNum(wallet.day.chips)} chips`, { font: 13, width: 72, frameAlign: "trailing", weight: "semibold", monospacedDigit: true, lineLimit: 1, minScale: .8 }) : null,
    icon(stats ? "x" : "chart-bar", "bjShow", stats ? "Close statistics" : "Statistics", undefined, { to: stats ? "table" : "stats" })];
}
const bjBtn = (word, action, args, width, gold, off) => Button({ action, args, style: "plain", hidden: off },
  Text(word, { ...BIG, color: gold ? BJ_INK : "#FFFFFF", ...MONO, width, height: 44, background: gold ? YELLOW : "#FFFFFF2E", cornerRadius: 10 }));

// a card at x in its row; null = face down. Rank and suit stay top left, so a covered card can still be read
function bjCard(c, k, x, room, cut) {
  const w = Math.round(40 * k), h = Math.round(56 * k) - cut, at = { width: w, height: h, offset: { x, y: 0 } };
  const edge = color => RoundedRectangle({ radius: 6, stroke: color, lineWidth: 1, width: w - 1, height: h - 1 });
  if (c === null) return ZStack({ ...at, label: "Face-down card" },
    RoundedRectangle({ radius: 6, fill: "#0B1F18", width: w, height: h }), edge("#FFFFFFB3"),
    Path({ d: [["M", .5, 0], ["L", 1, .5], ["L", .5, 1], ["L", 0, .5], Z], fill: "#FFFFFF59", width: w * .55, height: h * .55 }));
  const r = c % 13, suit = Math.floor(c / 13), rank = r === 0 ? "A" : r < 10 ? String(r + 1) : "JQK"[r - 10];
  const color = suit === 1 || suit === 2 ? "#C62828" : "#14181C";
  return ZStack({ ...at, align: "topLeading", label: ({ A: "Ace", J: "Jack", Q: "Queen", K: "King" }[rank] || rank) + " of " + BJ_SUIT_TH[suit] },
    RoundedRectangle({ radius: 6, fill: "#FFFFFF", width: w, height: h }), edge("#00000040"),
    VStack({ spacing: 0, width: Math.min(Math.round(22 * k), room - 1), margin: { leading: 1 }, padding: { top: 3 } },
      Text(rank, { font: Math.round(20 * k), weight: "bold", color, ...MONO, ...(rank === "10" && { fontWidth: "condensed", tracking: -1 }) }),
      Icon(BJ_SUITS[suit], { font: Math.round(14 * k), style: "fill", color })));
}
function bjFan(cards, width, k, cut = 0) {
  const w = Math.round(40 * k), step = cards.length > 1 ? Math.min(w + 4, Math.floor((width - w) / (cards.length - 1))) : 0;
  return ZStack({ align: "topLeading", frameAlign: "topLeading", width, height: Math.round(56 * k) - cut }, cards.map((c, i) => bjCard(c, k, i * step, i < cards.length - 1 ? step : w, cut)));
}
// label over cards; the split hand in play has a yellow border (and the word in its label)
// a split hand keeps 4 pt clear inside that border (2 pt line), more above the label: its cards are
// 2 pt shorter, so the total height stays the same
function bjSeat(label, cards, width, k, mark, split) {
  const pad = split ? 6 : 4, padding = split ? { top: 8, bottom: 6, leading: 6, trailing: 6 } : 4;
  return VStack({ align: "leading", spacing: split ? 0 : 4, padding, width, ...(mark && { border: { color: YELLOW, width: 2 }, cornerRadius: 8 }) },
    Text(label, { font: 13, weight: mark ? "bold" : "semibold", ...MONO, width: width - 2 * pad, height: 16, frameAlign: "leading" }),
    bjFan(cards, width - 2 * pad, k, split ? 2 : 0));
}
const bjPoints = cards => { const x = bjTotal(cards); return x.soft && x.total < 21 ? "Soft " + x.total : String(x.total); };
function bjHands(bj, width, k) {
  const split = bj.hands.length > 1, w = split ? Math.floor((width - 8) / 2) : width;
  return HStack({ spacing: 8, width, align: "top" }, bj.hands.map((h, i) => {
    const now = split && !bj.over && i === bj.at;
    return bjSeat(`${now ? "Now" : "You"} ${bjPoints(h.c)} · ${split && bjPoints(h.c).startsWith("Soft") ? "" : "bet "}${h.bet}`, h.c, w, k, now, split);
  }));
}
// verdict (icon and words), the reason, and the average of his move and the best one
function bjWhy(e, width, but) {
  const M = BJ_NAMES, ev = bjEV(e.cell);
  let mark = "check", color = "#7CE0A0", text = `Right. ${M[e.best]} is best.`, moves = [e.best, e.next];
  if (e.ok === null) {
    const close = Object.keys(ev).sort((a, b) => ev[b] - ev[a]).slice(0, 2);
    mark = "equals"; color = YELLOW; text = `Close call: ${M[close[0]]} and ${M[close[1]]} are almost equal.`;
    moves = close;
  } else if (!e.ok) {
    mark = "x"; color = "#FF9D92"; moves = [e.best, e.move];
    text = but ? `But ${M[e.move]} was wrong. ${M[e.best]} is better.` : `Wrong. ${M[e.best]} is better than ${M[e.move]}.`;
  }
  // a pair that was split before has no average for Double: leave it out
  const avg = moves.filter(m => ev[m] !== undefined).map(m => `${M[m]} ${bjSign(ev[m])}`).join(", ");
  return [HStack({ spacing: 6, width },
    Icon(mark, { font: 13, weight: "bold", color }),
    Text(text, { ...SEMI, lineLimit: width < 280 ? 2 : 1, minScale: .7, ...LEFT })),
    bjSay(e.ok === null ? "Averages are almost equal, so it is not counted." : bjReason(e.cell, e.best), { width, frameAlign: "leading" }),
    bjSay("Average per 100 chips: " + avg, { width, frameAlign: "leading", monospacedDigit: true, lineLimit: width < 280 ? 2 : 1 })];
}
function bjResult(bj) {
  const h = bj.hands[0], n = bj.net;
  if (n > 0 && !h.split && bjNatural(h.c)) return `Blackjack! ${bjSign(n)} chips`;
  return n > 0 ? `Won ${bjSign(n)} chips` : n < 0 ? `Lost ${bjSign(n)} chips` : "Push. Bet returned.";
}
const bjTop = (width, k, ...kids) => VStack({ align: "leading", spacing: 0, width, height: 2 * (Math.round(56 * k) + 28) }, ...kids);
// the chip table: what stands above, what it says, and the buttons
function bjTable(ctx, wallet, bj, L, W, k) {
  const s = ctx.state, cw = Math.floor((W - 24) / 4), tw = W - 8, day = wallet && wallet.day, open = bjOpen(bj);
  const practice = bjBtn("Practice", "bjShow", { to: "practice" }, cw);
  const rules = VStack({ align: "leading", spacing: 4, padding: { leading: 4, top: 4 } },
    BJ_RULES.map(t => Text(t, { font: 13, lineLimit: 1, minScale: .8 })));
  const table = () => [
    bjSeat(bj.over ? `Dealer ${bjTotal(bj.dealer).total}` : "Dealer", bj.over ? bj.dealer : [bj.dealer[0], null], L, k),
    bjHands(bj, L, k)];
  const say = text => bjSay(text, { font: 15, width: tw, frameAlign: "leading" });
  if (open) {
    const e = bj.log[bj.log.length - 1], moves = bjMoves(wallet, bj), n = bjStamp({ wallet, bj });
    return { top: bjTop(L, k, table()),
      msg: e ? bjWhy(e, tw) : [say(bj.d < bjDay(ctx.now) ? "Unfinished hand from an earlier day. Finish it first." : "Your turn. Pick a move.")],
      buttons: ["H", "S", "D", "P"].map(m => bjBtn(BJ_NAMES[m], "bjPlay", { move: m, n }, cw, false, !moves.includes(m))) };
  }
  if (!day) return { top: bjTop(L, k, rules),
    msg: [bj && bj.over && bj.late ? say(`Old hand finished: ${bjResult(bj).replace(/\.$/, "")}. Counts for that day.`) : null, say("1,000 free chips a day. For play only, not money.")],
    buttons: [bjBtn("Get today's 1,000 chips", "bjClaimDay", {}, 3 * cw + 16, true), practice] };
  // one chip hand at a time: no bet while a Poker hand is open
  if (pkOpen(s.pk)) return { top: bjTop(L, k, bj ? table() : rules), msg: [say("Finish your Poker hand first.")],
    buttons: [bjBtn("Go to Poker", "bjGame", { to: "pk" }, 3 * cw + 16, true), practice] };
  const can = bjStakes(wallet), buttons = BJ_STAKES.map(x => bjBtn("Bet " + x, "bjBet", { stake: x, n: day.hands }, cw, false, !can.includes(x))).concat(practice);
  if (!bj) return { top: bjTop(L, k, rules), msg: [say(can.length ? "Pick a bet. Cards are dealt at once." : BJ_OUT)], buttons };
  const e = [...bj.log].reverse().find(x => x.ok === false) || bj.log[bj.log.length - 1];
  const why = e ? bjWhy(e, tw, bj.net > 0 && e.ok === false) : [bjSay("No decision in this hand.", { width: tw, frameAlign: "leading" })];
  if (!can.length) why.splice(2, 1, bjSay(BJ_OUT, { width: tw, frameAlign: "leading", weight: "semibold" }));
  return { top: bjTop(L, k, table()),
    msg: [Text(bjResult(bj), { font: 17, weight: "bold", ...MONO, width: tw, frameAlign: "leading", accentable: true }), why],
    buttons };
}
// practice: a question from the teaching table, no chips
function bjLesson(ctx, L, W, k) {
  const q = ctx.state.drill, h = q.h, cw = Math.floor((W - 24) / 4), pair = h.cell[0] === "p";
  const done = q.n - (h.move ? 0 : 1), side = { ...ONE, minScale: .8, width: L - 128, frameAlign: "trailing" };
  const top = bjTop(L, k,
    HStack({ spacing: 0, width: L, align: "top" },
      bjSeat("Dealer", [h.up, null], 120, k),
      VStack({ align: "trailing", spacing: 4, padding: { top: 4, leading: 4, trailing: 4 }, width: L - 120 },
        Text(`Level ${q.lvl}: ${BJ_LEVELS[q.lvl - 1]}`, { ...side, weight: "semibold", accentable: true }),
        Text(`${q.ok} of ${done} right`, { ...side, monospacedDigit: true }))),
    bjSeat(`You ${bjPoints(h.c)}`, h.c, L, k));
  if (!h.move) return { top, msg: [bjSay("Pick the best move. No chips used.", { font: 15, width: W - 8, frameAlign: "leading" })],
    buttons: ["H", "S", "D", "P"].map(m => bjBtn(BJ_NAMES[m], "bjDrillAnswer", { move: m, n: q.n }, cw, false, m === "P" && !pair)) };
  const can = pair ? ["H", "S", "D", "P"] : ["H", "S", "D"], { best } = bjJudge(h.c, h.up, can, false);
  return { top, msg: bjWhy({ cell: h.cell, move: h.move, best, ok: h.move === best, next: bjNext(h.cell, can, best) }, W - 8),
    buttons: [bjBtn("Next", "bjDrillNext", {}, 2 * cw + 8, true), bjBtn("Play with chips", "bjShow", { to: "table" }, 2 * cw + 8)] };
}
// statistics: days won, lost and not played
function bjReport(ctx, wallet, W) {
  const x = bjStats(wallet, ctx.now), a = x.all, wk = x.week, line = (text, o) => Text(text, { ...ONE, minScale: .7, padding: { horizontal: 4 }, width: W, frameAlign: "leading", ...o });
  const boxes = [["Won", wk.won, "trophy"], ["Lost", wk.lost, "trend-down"], wk.even > 0 && ["Even", wk.even, "equals"], ["Not played", wk.none, "moon"]].filter(Boolean);
  const bw = Math.floor((W - 8 * (boxes.length - 1)) / boxes.length);
  // the right decisions of the game in view. The total is split once a Poker hand was counted
  const s = ctx.state, pk = s.pk, acc = s.game === "pk" ? x.pkAcc : x.acc;
  const here = pkOpen(pk) ? pk.log.filter(e => e[4] !== null).length : 0;
  const poker = a.pk !== 0 || (pk && (pk.over || !pk.btn)) || x.pkAcc.judged > here;
  return VStack({ ...COL, width: W, height: 246 },
    line(x.today === null ? "Not played today" : `Today ${bjSign(x.today)} chips`, { font: 20, weight: "bold", accentable: true }),
    line("Last 7 days (counted in days)", { weight: "semibold" }),
    HStack({ spacing: 8 }, boxes.map(([word, n, mark]) => VStack({ spacing: 0, width: bw, height: 76, background: "#FFFFFF1F", cornerRadius: 10 },
      Icon(mark, { font: 15, weight: "bold" }),
      Text(String(n), { font: 28, weight: "bold", monospacedDigit: true, lineLimit: 1 }),
      Text(word, { ...ONE, minScale: .8 })))),
    line("All time", { weight: "semibold", padding: { horizontal: 4, top: 4 } }),
    line(`Won ${a.won} · Lost ${a.lost} · Even ${a.even} · Not played ${a.none} ${a.none === 1 ? "day" : "days"}`, { monospacedDigit: true, lineLimit: 2 }),
    poker ? line(`Total ${bjSign(a.net)} · Blackjack ${bjSign(a.bj)} · Poker ${bjSign(a.pk)}`, { monospacedDigit: true, minScale: .8 })
      : line(`Total ${bjSign(a.net)} chips`, { monospacedDigit: true }),
    line(acc.judged ? `Right decisions ${acc.pct}% (${acc.good} of ${acc.judged})` : "Right decisions: no data yet", { ...BIG, monospacedDigit: true }),
    a.won + a.lost + a.even ? null : line("Finish a hand to start the statistics."));
}
// one view of the game for both sizes. render never writes: a day that is over is closed on a copy
function bjView(ctx, L, W, k) {
  const s = ctx.state, { wallet, bj } = bjRoll(s.wallet, s.bj, ctx.now, s.pk), poker = s.game === "pk";
  if (s.bjView === "stats") return { wallet, report: bjReport(ctx, wallet, L), buttons: [bjBtn("Back to the game", "bjShow", { to: "table" }, W, true)] };
  if (s.bjView === "practice") {
    if (poker && s.pkDrill && s.pkDrill.h) return { wallet, ...pkLesson(ctx, L, W, k) };
    if (!poker && s.drill && s.drill.h) return { wallet, ...bjLesson(ctx, L, W, k) };
  }
  return { wallet, ...(poker ? pkTableView(ctx, wallet, L, W, k) : bjTable(ctx, wallet, bj, L, W, k)) };
}
const bjMsg = (width, height, lines) => VStack({ align: "leading", spacing: 2, padding: { horizontal: 4 }, width, height, frameAlign: "topLeading" }, lines);
// the top line, 2 rows of cards, message and buttons, each at a fixed place
function bjLarge(ctx) {
  const s = ctx.state, W = ctx.width - 32, v = bjView(ctx, W, W, 1);
  return VStack({ ...root, spacing: 0 },
    VStack({ align: "leading", spacing: 0, width: W, height: 326 },
      HStack({ spacing: 8, width: W, height: 32 }, gameBar(s.game === "pk" ? "Poker" : "Blackjack"), Spacer({ minLength: 0 }), bjRight(s, v.wallet)),
      VStack({ ...COL, width: W, height: 246 }, v.report || [v.top, bjMsg(W, 74, v.msg)]),
      HStack({ spacing: 8, width: W, height: 44, margin: { top: 4 } }, v.buttons)));
}

// ---- drawing: Poker (in the places of Blackjack). Play chips only
const PK_STREET = ["Before the flop", "Flop", "Turn", "River"], PK_AT = ["before the flop", "on the flop", "on the turn", "on the river"];
const PK_ON = ["Before the flop", "On the flop", "On the turn", "On the river"], PK_TAG = ["Preflop", "Flop", "Turn", "River"];
const PK_RULES = ["Texas Hold'em against one player", "Blinds 10 and 20, taking turns", "Raise half the pot, the pot or all-in", "Win chances are estimates"];
const PK_ASK = ["Which hand wins?", "Call or fold?", "Raise or fold?"];
const PK_HAS = ["a high card", "a pair", "two pair", "three of a kind", "a straight", "a flush", "a full house", "four of a kind", "a straight flush"];
const PK_SEAT = { UTG: "You are first to act.", CO: "You are in the cutoff, 3 players behind you. Everyone folded.",
  BTN: "You are on the button. Everyone folded to you.", SB: "You are the small blind. Everyone folded to you." };
const PK_FROM = { UTG: "as first to act", CO: "from the cutoff", BTN: "from the button", SB: "from the small blind" };
const PK_MARKS = { good: ["check", "#7CE0A0"], bad: ["x", "#FF9D92"], even: ["equals", YELLOW] };
// text with a 4-digit amount may shrink a little more
const pkScale = text => /\d,\d{3}/.test(text) ? .7 : .8;
// practice searches for a question that fits: it needs well mixed numbers, so one draw seeds a small generator (mulberry32)
const seeded = a => () => {
  a = a + 0x6D2B79F5 | 0;
  let t = Math.imul(a ^ a >>> 15, 1 | a);
  t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
const pkRandom = () => seeded(Math.floor(Math.random() * 4294967296));
const pkText = (text, width, o) => Text(text, { ...ONE, minScale: pkScale(text), width, frameAlign: "leading", ...o });
const pkMark = (kind, text, width, lines) => HStack({ spacing: 6, width },
  Icon(PK_MARKS[kind][0], { font: 13, weight: "bold", color: PK_MARKS[kind][1] }),
  Text(text, { ...SEMI, lineLimit: lines, minScale: pkScale(text), ...LEFT }));
// board cards at their places; a place with no card yet is one flat fill
function pkPlaces(cards, count, k) {
  const w = Math.round(40 * k), h = Math.round(56 * k);
  return ZStack({ align: "topLeading", frameAlign: "topLeading", width: count * (w + 4) - 4, height: h }, Array.from({ length: count }, (_, i) => i < cards.length
    ? bjCard(cards[i], k, i * (w + 4), w, 0)
    : RoundedRectangle({ radius: 6, fill: "#FFFFFF1A", width: w, height: h, offset: { x: i * (w + 4), y: 0 } })));
}
function pkBoard(cards, count, pot, width, k) {
  const places = count * (Math.round(40 * k) + 4) - 4;
  return HStack({ spacing: 8, width },
    pkPlaces(cards, count, k),
    VStack({ spacing: 0, width: width - places - 8 },
      Text("Pot", { ...ONE }),
      Text(bjNum(pot), { font: 20, weight: "bold", lineLimit: 1, minScale: .8, monospacedDigit: true, contentTransition: "numericText" })));
}
function pkSeat(label, spoken, cards, button, width, k) {
  const w = Math.round(40 * k);
  return VStack({ ...COL, padding: 4, width },
    pkText(label, width - 8, { weight: "semibold", height: 16, ...(spoken && { label: spoken }) }),
    HStack({ spacing: 6, width: width - 8 }, bjFan(cards, 2 * w + 4, k),
      button ? Text("Button", { ...SEMI, color: YELLOW, lineLimit: 1, minScale: .8 }) : null,
      Spacer({ minLength: 0 })));
}
// the chip table. The computer's cards come in only after a showdown
function pkHandRows(pk, L, k) {
  const half = Math.floor((L - 8) / 2), bet = i => pk.put[i] === pk.S ? "all-in" : bjNum(pk.put[i]) + " in";
  const said = (who, i) => pk.put[i] === pk.S ? null : `${who} put in ${bjNum(pk.put[i])} chips`;
  return [
    VStack({ ...COL, padding: 4, width: L },
      Text(PK_STREET[pk.st], { ...SEMI, lineLimit: 1, height: 16 }),
      pkBoard(pk.bd, 5, pk.put[0] + pk.put[1], L - 8, k)),
    HStack({ spacing: 8, width: L, align: "top" },
      pkSeat("You · " + bet(0), said("You have", 0), pk.me, pk.btn, half, k),
      pkSeat("Computer · " + bet(1), said("Computer has", 1), pk.end === "show" ? pk.op : [null, null], !pk.btn, half, k))];
}
// what the computer just did, and what a call costs now
function pkSaid(pk) {
  const say = pk.say, call = pkMoves(pk).find(x => x.m === "C");
  const what = !say ? "Your turn." : say === "K" ? "Computer checks." : say[0] === "C" ? "Computer calls." : say[0] === "A" ? "Computer is all-in."
    : `Computer ${pk.st > 0 && pk.rz === 1 ? "bets" : "raises to"} ${bjNum(say.slice(1))}.`;
  return call && call.add ? `${what} ${bjNum(call.add)} to call, pot ${bjNum(pk.put[0] + pk.put[1])}.` : what;
}
// [mark, words] of a judged decision [st, move, E, N, ok]; null when there was nothing to call
function pkVerdict([, m, E, N, ok]) {
  if (N === null) return null;
  if (ok === null) return ["even", E - N <= -10 ? "A bluff, not counted." : "Close call, not counted."];
  if (ok) return ["good", m === "F" ? "Right. Calling would be a mistake." : m === "C" ? "Right. Folding would be a mistake." : "Right not to fold."];
  return ["bad", m === "F" ? "Wrong. Calling was better." : "Wrong. Folding was better."];
}
// a chance always names the street of the decision that is already made
// (before: a new bet stands on the same street, so the line says that it speaks of the move already made)
function pkChance([st, , E, N], before) {
  const on = before ? "Your last move, " + PK_AT[st] : PK_ON[st];
  return N === null ? `${on}: you win about ${E}% (estimate).` : `${on}: you win about ${E}%, need ${N}%.`;
}
function pkWhy(e, width, roomy, but, before) {
  const v = pkVerdict(e), text = but ? `But ${e[1] === "F" ? "folding" : "calling"} ${PK_AT[e[0]]} was wrong.` : v && v[1];
  return [v && pkMark(v[0], text, width, roomy ? 2 : 1), pkText(pkChance(e, before), width, { lineLimit: roomy || before ? 2 : 1 })].filter(Boolean);
}
// the same decision on one line, when there is no room for two
function pkShort(e, width, but) {
  const [st, m, E, N, ok] = e;
  if (N === null) return pkText(pkChance(e), width);
  const word = ok === null ? E - N <= -10 ? "a bluff" : "close call" : m === "F" ? ok ? "right fold" : "wrong fold" : m === "C" ? ok ? "right call" : "wrong call" : "right raise";
  return pkMark(ok === null ? "even" : ok ? "good" : "bad", `${but ? "But " : ""}${PK_TAG[st]}: ${word}. Win ${E}%, need ${N}%.`, width, 1);
}
function pkOpenLines(pk, now, width, k) {
  const e = pk.log[pk.log.length - 1], old = pk.d < bjDay(now), said = pkSaid(pk);
  const call = pkMoves(pk).find(x => x.m === "C"), before = !!e && e[0] === pk.st && !!call && call.add > 0;
  return [Text(said, { ...BIG, lineLimit: 1, minScale: pkScale(said), width, frameAlign: "leading", accentable: true }),
    old ? pkText("Unfinished hand from an earlier day. Finish it first.", width) : null,
    !e ? null : old ? pkShort(e, width) : pkWhy(e, width, false, false, before)].flat().filter(Boolean);
}
function pkOverLines(pk, width, k, can) {
  const result = pk.net > 0 ? `Won ${bjSign(pk.net)} chips` : pk.net < 0 ? `Lost ${bjSign(pk.net)} chips` : "Split pot. Bets returned.";
  const mine = "You: " + pkName(pk.me.concat(pk.bd));
  const hands = pk.end === "fold" ? ["You folded."] : pk.end === "cfold" ? [mine, "The computer folded."] : [mine, "Computer: " + pkName(pk.op.concat(pk.bd))];
  // both hands have the same name and one still wins: the cards beside the named ones decide (the kicker)
  const kicker = pk.end === "show" && pk.net !== 0 && hands[1] === "Computer: " + mine.slice(5);
  const joined = kicker ? `Both: ${mine.slice(5).replace("Two pair, ", "")}. ${pk.net > 0 ? "Your" : "Its"} kicker wins.` : hands.join(" · ");
  const two = !kicker && hands.length > 1 && joined.length > 54;
  // the first wrong decision, else the last judged one, else the last one
  const bad = pk.log.find(x => x[4] === false), e = bad || [...pk.log].reverse().find(x => x[4] !== null) || pk.log[pk.log.length - 1];
  const but = !!bad && pk.net > 0;
  const why = !e ? [pkText("No decision in this hand.", width)] : two ? [pkShort(e, width, but)] : pkWhy(e, width, false, but);
  if (!can) why.splice(why.length - 1, 1, pkText("Poker needs 20 chips. New chips tomorrow.", width, { weight: "semibold" }));
  return [Text(result, { font: 17, weight: "bold", lineLimit: 1, minScale: pkScale(result), width, frameAlign: "leading", accentable: true }),
    (two ? hands : [joined]).map(t => pkText(t, width)), why].flat();
}
// names one decision of one hand, so that a second tap on an old picture does nothing
const pkStamp = s => s.wallet && s.wallet.day && s.pk ? [s.wallet.day.hands, s.pk.log.length, s.pk.st, s.pk.put[0], s.pk.put[1]].join(".") : null;
// five places: Fold, Check or Call, half pot, pot, All-in
function pkButtons(pk, n, W) {
  const list = pkMoves(pk), noBet = !Math.max(...pk.bets), width = Math.floor((W - 32) / 5);
  return ["F", "C", "H", "T", "A"].map(m => {
    const o = list.find(x => x.m === m);
    const raise = (m === "H" || m === "T") && !noBet;
    const word = m === "F" ? "Fold" : m === "C" ? o && o.add ? "Call" : "Check" : m === "A" ? "All-in" : noBet ? "Bet" : "Raise";
    const chips = !o || m === "F" || (m === "C" && !o.add) ? "" : bjNum(m === "C" || m === "A" ? o.add : o.to);
    const amount = chips && raise ? "to " + chips : chips;
    const fit = { lineLimit: 1, minScale: pkScale(amount) };
    return Button({ action: "pkPlay", args: { move: m, n }, style: "plain", hidden: !o, label: amount ? `${word} ${amount}` : word },
      VStack({ spacing: 0, width, height: 44, background: "#FFFFFF2E", cornerRadius: 10 },
        Text(word, { ...SEMI, ...fit }),
        amount ? Text(amount, { font: 13, monospacedDigit: true, ...fit }) : null));
  });
}
function pkTableView(ctx, wallet, L, W, k) {
  const s = ctx.state, pk = s.pk, day = wallet && wallet.day, open = pkOpen(pk), tw = W - 8;
  const cw = Math.floor((W - 24) / 4), practice = bjBtn("Practice", "bjShow", { to: "practice" }, cw);
  const rules = VStack({ align: "leading", spacing: 4, padding: { leading: 4, top: 4 } },
    PK_RULES.map(t => Text(t, { font: 13, lineLimit: 1, minScale: .8 })));
  const today = pk && (open || (day && pk.d === day.d));
  const top = bjTop(L, k, today ? pkHandRows(pk, L, k) : rules);
  const say = text => bjSay(text, { font: 15, width: tw, frameAlign: "leading" });
  if (open) return { top, msg: pkOpenLines(pk, ctx.now, tw, k), buttons: pkButtons(pk, pkStamp({ wallet, pk }), W) };
  if (!day) {
    const late = pk && pk.over && pk.late && wallet.days.length && wallet.days[wallet.days.length - 1][0] === pk.d;
    const old = late ? pk.net ? `${pk.net > 0 ? "Won" : "Lost"} ${bjSign(pk.net)} chips` : "Split pot" : null;
    return { top, msg: [old ? say(`Old hand finished: ${old}. Counts for that day.`) : null, say("1,000 free chips a day. For play only, not money.")],
      buttons: [bjBtn("Get today's 1,000 chips", "bjClaimDay", {}, 3 * cw + 16, true), practice] };
  }
  if (bjOpen(s.bj)) return { top, msg: [say("Finish your Blackjack hand first.")],
    buttons: [bjBtn("Go to Blackjack", "bjGame", { to: "bj" }, 3 * cw + 16, true), practice] };
  const can = day.chips >= PK_BB;
  const msg = today ? pkOverLines(pk, tw, k, can) : [say(can ? "Press Deal. Blinds go in at once." : "Poker needs 20 chips. New chips tomorrow.")];
  return { top, msg, buttons: [bjBtn(today ? "Next hand" : "Deal", "pkBet", { n: day.hands }, 3 * cw + 16, true, !can), practice] };
}
// the right move of a practice question, from the question alone
function pkBestMove(h) {
  if (h.cell.includes("@")) { const [hand, pos] = h.cell.split("@"); return pkRange(pos).has.has(hand) ? "R" : "F"; }
  if (h.cell[0] === "w") return pkValue([...h.a, ...h.bd]) > pkValue([...h.b, ...h.bd]) ? "1" : "2";
  return h.cell[0] === "c" ? "C" : "F";
}
// why one hand beats the other
function pkWins(h, best) {
  const a = [...h.a, ...h.bd], b = [...h.b, ...h.bd], x = pkCat(pkValue(a)), y = pkCat(pkValue(b));
  if (x !== y) return `A has ${PK_HAS[x]}, B has ${PK_HAS[y]}.`;
  const one = pkName(a), two = pkName(b);
  return one !== two ? `A: ${one}. B: ${two}.` : `Both: ${one}. ${best === "1" ? "A" : "B"}'s other cards are higher.`;
}
// practice: no chips. The kind of question comes from its cell, not from the level
function pkLesson(ctx, L, W, k) {
  const q = ctx.state.pkDrill, h = q.h, cw = Math.floor((W - 24) / 4), tw = W - 8, half = Math.floor((L - 8) / 2);
  const type = h.cell.includes("@") ? 3 : h.cell[0] === "w" ? 1 : 2, done = q.n - (h.move ? 0 : 1);
  const best = h.move ? pkBestMove(h) : null, right = h.move === best;
  const head = HStack({ spacing: 8, width: L, height: 16, padding: { horizontal: 4 } },
    Text(`Level ${type}: ${PK_ASK[type - 1]}`, { ...SEMI, lineLimit: 1, minScale: .8, ...LEFT, accentable: true }),
    Text(`${q.ok} of ${done} right`, { ...ONE, minScale: .8, monospacedDigit: true }));
  const big = 2 * k, rows = type === 1 ? [head,
    HStack({ spacing: 0, width: L, padding: { horizontal: 4 } }, pkPlaces(h.bd, 5, k), Spacer({ minLength: 0 })),
    HStack({ spacing: 8, width: L, align: "top" }, bjSeat("Hand A", h.a, half, k, best === "1"), bjSeat("Hand B", h.b, half, k, best === "2"))
  ] : type === 2 ? [head,
    HStack({ spacing: 0, width: L, padding: { horizontal: 4 } }, pkBoard(h.bd, 4, h.X + h.B, L - 8, k)),
    HStack({ spacing: 8, width: L, align: "top" }, bjSeat("You", h.me, half, k), bjSeat("Computer", h.op, half, k))
  ] : [head,
    VStack({ spacing: 8, width: L, padding: { top: 4 } },
      bjFan(h.c, 2 * Math.round(40 * big) + 4, big),
      Text("6 players", { ...ONE }))];
  const top = VStack({ ...COL, width: L, height: 2 * (Math.round(56 * k) + 28) }, rows);
  const line = (text, o) => pkText(text, tw, { lineLimit: 2, ...o });
  const words = type === 1 ? ["Hand A wins", "1", "Hand B wins", "2"] : type === 2 ? ["Fold", "F", "Call " + h.B, "C"] : ["Fold", "F", "Raise", "R"];
  if (!h.move) return { top,
    msg: type === 1 ? [line("Which hand wins?", { font: 15 }), line("No chips used.")]
      : type === 2 ? [line(`Pot ${h.X}. Computer bets ${h.B}. No more bets.`, { font: 15 })]
      : [line(PK_SEAT[h.pos], { font: 15 })],
    buttons: [0, 2].map(i => bjBtn(words[i], "pkDrillAnswer", { move: words[i + 1], n: q.n }, 2 * cw + 8)) };
  const mark = text => pkMark(right ? "good" : "bad", (right ? "Right. " : "Wrong. ") + text, tw, 2);
  const msg = type === 1 ? [mark(pkWins(h, best))]
    : type === 2 ? [mark(`${best === "C" ? "Call" : "Fold"} was better.`),
      line(`${h.W} of 44 river cards win: ${Math.round(100 * h.W / 44)}%.`),
      line(`You need ${Math.round(100 * h.B / (h.X + 2 * h.B))}%: ${h.B} to win ${h.X + h.B}.`)]
    : [mark(`${best === "R" ? "Raise" : "Fold"} ${h.cell.split("@")[0]} ${PK_FROM[h.pos]}.`), line("General guide (pokerskill.com chart), not a law.")];
  return { top, msg, buttons: [bjBtn("Next", "pkDrillNext", {}, 2 * cw + 8, true), bjBtn("Play with chips", "bjShow", { to: "table" }, 2 * cw + 8)] };
}

// ---- menu
const GAMES = [["chess", "Chess"], ["bj", "Blackjack", "spade"], ["pk", "Poker", "poker-chip"], ["sd", "Sudoku", "grid-nine"], ["rv", "Reversi", "circle-half"]];
// a short line when a round is open
function openLine(s, id) {
  if (id === "chess") return !s.over && s.hist.length ? "Move " + parse(s.fen).n : null;
  if (id === "bj") return bjOpen(s.bj) ? "Hand open" : null;
  if (id === "pk") return pkOpen(s.pk) ? "Hand open" : null;
  if (id === "sd") {
    if (!s.sd || !s.sd.p[s.sd.l]) return null;
    const { z, done } = sdLook(s.sd);
    return !done && z.e !== SD_EMPTY ? "In progress" : null;
  }
  return s.rv && rvInPlay(s.rv) ? "In progress" : null;
}
function menu(ctx) {
  const s = ctx.state, last = GAMES.find(g => g[0] === s.from) || GAMES[0], line = openLine(s, last[0]), word = line ? "Continue" : "Play";
  // chess has no icon of its own: the knight of the board
  const mark = ([, , art], color) => art ? Icon(art, { font: 28, style: "fill", color, width: 32, height: 32 })
    : ZStack({ width: 32, height: 32 }, Path({ d: SHAPE.N, width: 32, height: 32, fill: color }));
  const open = (to, label, face) => Button({ action: "bjGame", args: { to }, style: "plain", label }, face);
  const tile = g => {
    const [to, name] = g, more = openLine(s, to);
    // the empty third line keeps mark and name at the same height in every tile
    return open(to, more ? `${name}, ${more}` : name, VStack({ spacing: 4, width: 151, height: 96, background: "#FFFFFF24", cornerRadius: 14 },
      mark(g, "#FFFFFF"), Text(name, { font: 15, weight: "semibold", lineLimit: 1 }), Text(more || " ", { ...ONE })));
  };
  const rest = GAMES.filter(g => g !== last), ink = { color: BJ_INK, lineLimit: 1 };
  return VStack({ ...root },
    VStack({ spacing: 8, width: 310, height: 326 },
      Text("Games", { font: 22, weight: "bold", lineLimit: 1, width: 310, height: 28, frameAlign: "leading", padding: { leading: 4 } }),
      open(last[0], [last[1], line, word].filter(Boolean).join(", "), HStack({ spacing: 12, width: 310, height: 82, padding: { horizontal: 16 }, background: YELLOW, cornerRadius: 14 },
        mark(last, BJ_INK),
        VStack({ align: "leading", spacing: 2, ...LEFT },
          Text(last[1], { font: 17, weight: "bold", ...ink }),
          line ? Text(line, { font: 13, ...ink }) : null),
        Text(word, { ...BIG, ...ink }))),
      [0, 2].map(i => HStack({ spacing: 8 }, rest.slice(i, i + 2).map(tile)))));
}
// Sudoku and Reversi: the top line and one board
const page = (top, body) => VStack({ ...root, spacing: 4 },
  HStack({ spacing: 8, width: 310, height: 32 }, top),
  VStack({ width: 310, height: 290 }, body));
// size x size cells; cell(i) gives [node, label], no label = not a button
const grid = (size, action, cell) => VStack({ spacing: 0 }, Array.from({ length: size }, (_, r) => HStack({ spacing: 0 }, Array.from({ length: size }, (_, c) => {
  const i = r * size + c, [node, label] = cell(i);
  return label ? Button({ action, args: { i }, style: "plain", label: `${label}, row ${r + 1}, column ${c + 1}` }, node) : node;
}))));
const heading = text => Text(text, { font: 17, weight: "semibold", ...MONO, ...LEFT, accentable: true });
const goldButton = (word, action, width) => Button({ action, style: "plain" },
  Text(word, { ...SEMI, color: BJ_INK, lineLimit: 1, minScale: .8, width, height: 32, background: YELLOW, cornerRadius: 8 }));
const EDGE = { color: "#1E3A30", width: 1 }, RED = "#FF9D92";

// ---- Sudoku
// sd = { l: level, c: chosen cell, p: [per level null or { n: puzzle number, g: givens, e: your entries }], ask while Clear asks }
// g and e are 81 digits, "0" = empty
const SD_LEVEL = ["Easy", "Medium", "Hard"], SD_GIVENS = [40, 32, 26], SD_EMPTY = "0".repeat(81);
const sdBox = i => (i / 27 | 0) * 3 + (i % 9 / 3 | 0);
const sdSees = (i, j) => i !== j && (i % 9 === j % 9 || (i / 9 | 0) === (j / 9 | 0) || sdBox(i) === sdBox(j));
// solutions of g (81 numbers, 0 = empty), counted up to 2
function sdCount(g) {
  const r = Array(9).fill(0), c = r.slice(), b = r.slice(), open = [];
  for (let i = 0; i < 81; i++) if (g[i]) { const m = 1 << g[i]; r[i / 9 | 0] |= m; c[i % 9] |= m; b[sdBox(i)] |= m; } else open.push(i);
  let found = 0;
  const search = left => {
    if (!left) { found++; return; }
    // the empty cell with the fewest numbers left
    let at = 0, free = 0, least = 10;
    for (let k = 0; k < left && least > 1; k++) {
      const i = open[k], f = 1022 & ~(r[i / 9 | 0] | c[i % 9] | b[sdBox(i)]);
      let n = 0;
      for (let x = f; x; x &= x - 1) n++;
      if (n < least) { least = n; at = k; free = f; }
    }
    const i = open[at], y = i / 9 | 0, x = i % 9, z = sdBox(i);
    open[at] = open[left - 1]; open[left - 1] = i;
    while (free && found < 2) {
      const m = free & -free; free ^= m;
      r[y] |= m; c[x] |= m; b[z] |= m;
      search(left - 1);
      r[y] ^= m; c[x] ^= m; b[z] ^= m;
    }
    open[left - 1] = open[at]; open[at] = i;
  };
  search(open.length);
  return found;
}
function shuffle(a, rng) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}
const SD_MADE = new Map();
// the givens of puzzle n of a level, always the same: a shuffled full grid, then cells are taken out while one solution stays
function sdMake(level, n) {
  const id = n * 3 + level;
  if (SD_MADE.has(id)) return SD_MADE.get(id);
  const rng = seeded(id), lines = () => shuffle([0, 1, 2], rng).flatMap(band => shuffle([0, 1, 2], rng).map(k => band * 3 + k));
  let g, left;
  do {
    const rows = lines(), cols = lines(), num = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rng);
    g = rows.flatMap(y => cols.map(x => num[(y % 3 * 3 + (y / 3 | 0) + x) % 9]));
    left = 81;
    for (const i of shuffle([...g.keys()], rng)) {
      if (left <= SD_GIVENS[level]) break;
      const v = g[i];
      g[i] = 0;
      if (sdCount(g) === 1) left--; else g[i] = v;
    }
    // Hard may stop at 27; a grid that cannot get there is thrown away
  } while (left > SD_GIVENS[level] + (level === 2 ? 1 : 0));
  SD_MADE.set(id, g.join(""));
  return SD_MADE.get(id);
}
const sdFresh = (level, n) => ({ n, g: sdMake(level, n), e: SD_EMPTY });
// the puzzle of the level in view; a level never opened shows its first one
const sdPuzzle = sd => sd.p[sd.l] || sdFresh(sd.l, 1);
const sdBlank = () => ({ l: 0, c: null, p: [null, null, null] });
// for an action: a copy without an open question, in which the level in view has its puzzle
function sdOpen(saved, level) {
  const sd = bjCopy(saved) || sdBlank();
  delete sd.ask;
  if (level !== undefined) { sd.l = level; sd.c = null; }
  sd.p[sd.l] = sdPuzzle(sd);
  return sd;
}
function sdLook(sd) {
  const z = sdPuzzle(sd), all = Array.from(z.g, (v, i) => v === "0" ? z.e[i] : v);
  const bad = all.map((v, i) => v !== "0" && all.some((w, j) => w === v && sdSees(i, j)));
  return { z, all, bad, done: all.every((v, i) => v !== "0" && !bad[i]) };
}
function sudoku(ctx) {
  const sd = ctx.state.sd || sdBlank(), { z, all, bad, done } = sdLook(sd), chosen = done ? null : sd.c;
  const level = () => Button({ action: "sdLevel", style: "plain", label: `Level ${SD_LEVEL[sd.l]}, change level` },
    Text(SD_LEVEL[sd.l], { ...SEMI, lineLimit: 1, width: 72, height: 32, ...TILE }));
  const key = n => {
    const erase = all[chosen] === String(n), face = { width: 32, height: 32, color: BJ_INK, background: YELLOW, cornerRadius: 8, border: EDGE };
    return Button({ action: "sdNum", args: { n }, style: "plain", ...(erase && { label: "Erase" }) },
      erase ? Icon("x", { font: 18, weight: "bold", ...face }) : Text(String(n), { font: 18, weight: "bold", ...face }));
  };
  const top = chosen !== null ? HStack({ spacing: 0 }, [1, 2, 3, 4, 5, 6, 7, 8, 9].map(key))
    : [gameBar(done ? "Solved!" : sd.ask ? "Clear all?" : "Sudoku"), Spacer({ minLength: 0 }), level(),
      done ? goldButton("New puzzle", "sdNew", 96)
        : icon("arrow-counter-clockwise", "sdClear", "Clear my numbers", false, undefined,
          sd.ask ? { background: YELLOW, color: BJ_INK } : z.e === SD_EMPTY ? { opacity: .4 } : {})];
  return page(top, grid(9, "sdTap", i => {
    const v = all[i] === "0" ? "" : all[i], given = z.g[i] !== "0", sel = chosen === i;
    // a clash is red, bold and framed: not told by colour alone
    const node = Text(v || " ", { font: 18, weight: given || bad[i] ? "bold" : "regular", width: 32, height: 32,
      border: bad[i] ? { color: RED, width: 2 } : EDGE,
      color: sel ? bad[i] ? "#9E1B12" : BJ_INK : bad[i] ? RED : given ? "#FFFFFF" : YELLOW,
      background: sel ? YELLOW : sdBox(i) % 2 ? "#FFFFFF0F" : "#FFFFFF2E" });
    const what = v ? `Your ${v}${bad[i] ? ", clashes" : ""}` : "Empty";
    return [node, given || done ? null : sel ? `Chosen, ${what.toLowerCase()}` : what];
  }));
}

// ---- Reversi
// rv = { b: 64 of "0" empty, "1" you (black, first), "2" rival; l: the rival's last move; say: who passed; over; ask while New game asks }
const RV_W = [100, -20, 10, 5, -20, -40, -2, -2, 10, -2, 1, 1, 5, -2, 1, 1];
const RV_START = "0".repeat(27) + "21" + "000000" + "12" + "0".repeat(27);
function rvFlips(b, i, p) {
  const out = [];
  if (b[i]) return out;
  const q = 3 - p, y = i >> 3, x = i & 7;
  for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) {
    let r = y + dy, c = x + dx, n = 0;
    while (r >= 0 && r < 8 && c >= 0 && c < 8 && b[r * 8 + c] === q) { r += dy; c += dx; n++; }
    if (n && r >= 0 && r < 8 && c >= 0 && c < 8 && b[r * 8 + c] === p) while (n) { out.push((y + dy * n) * 8 + x + dx * n); n--; }
  }
  return out;
}
const rvMoves = (b, p) => { const out = []; for (let i = 0; i < 64; i++) if (!b[i]) { const f = rvFlips(b, i, p); if (f.length) out.push([i, f]); } return out; };
function rvApply(b, [i, f], p) { const n = b.slice(); n[i] = p; for (const j of f) n[j] = p; return n; }
// weight of a square: corners are good, the squares beside them bad
const rvW = i => { const y = i >> 3, x = i & 7; return RV_W[Math.min(y, 7 - y) * 4 + Math.min(x, 7 - x)]; };
function rvSearch(b, p, depth, a, z, passed) {
  if (!depth) { let v = 0; for (let i = 0; i < 64; i++) if (b[i]) v += b[i] === p ? rvW(i) : -rvW(i); return v; }
  const moves = rvMoves(b, p);
  if (!moves.length) {
    if (!passed) return -rvSearch(b, 3 - p, depth - 1, -z, -a, true);
    let v = 0;
    for (const x of b) if (x) v += x === p ? 1000 : -1000;
    return v;
  }
  moves.sort((m, n) => rvW(n[0]) - rvW(m[0]));
  for (const m of moves) { a = Math.max(a, -rvSearch(rvApply(b, m, p), 3 - p, depth - 1, -z, -a)); if (a >= z) break; }
  return a;
}
// the rival looks 4 moves ahead
function rvBest(b, p) {
  let best = null, top = -1e9;
  for (const m of rvMoves(b, p)) { const v = -rvSearch(rvApply(b, m, p), 3 - p, 3, -1e9, -top); if (v > top) { top = v; best = m; } }
  return best;
}
const rvArr = text => Array.from(text, Number);
const rvFresh = () => ({ b: RV_START, l: null, say: "", over: false });
const rvInPlay = g => !g.over && g.b !== RV_START;
// your move, then the rival's until you can move again or nobody can; null = not a move
function rvPlay(g, i) {
  let b = rvArr(g.b);
  const f = rvFlips(b, i, 1);
  if (g.over || !f.length) return null;
  b = rvApply(b, [i, f], 1);
  let l = null, passed = false;
  for (let m; (m = rvBest(b, 2));) {
    b = rvApply(b, m, 2); l = m[0];
    if (rvMoves(b, 1).length) break;
    passed = true;
  }
  const say = l === null ? "Rival passed" : passed ? "You passed" : "";
  return { b: b.join(""), l, say, over: !rvMoves(b, 1).length && !rvMoves(b, 2).length };
}
// black has a thin light ring, so it stands out on the green
const rvDisc = (p, n) => p === 1 ? [Circle({ fill: "#000000", width: n, height: n }), Circle({ stroke: "#FFFFFFB3", lineWidth: 1.5, width: n, height: n })]
  : [Circle({ fill: "#FFFFFF", width: n, height: n })];
function reversi(ctx) {
  const g = ctx.state.rv || rvFresh(), b = rvArr(g.b), you = b.filter(x => x === 1).length, it = b.filter(x => x === 2).length;
  const score = (p, text) => [ZStack({ width: 12, height: 12, label: p === 1 ? "Black disc" : "White disc" }, rvDisc(p, 12)),
    Text(text, { font: 17, weight: "semibold", lineLimit: 1, minScale: .8, monospacedDigit: true, accentable: true })];
  // at the end the winner's number stands first
  const title = g.ask ? "New game?" : g.over ? you === it ? `Draw ${you} to ${it}` : `${you > it ? "You win" : "Rival wins"} ${Math.max(you, it)} to ${Math.min(you, it)}`
    : g.say ? `${g.say} · ${you} to ${it}` : null;
  const top = [icon("squares-four", "bjGame", "All games", false, { to: "menu" }),
    title ? heading(title) : HStack({ spacing: 4, ...LEFT }, score(1, `You ${you} ·`), score(2, `Rival ${it}`)),
    g.over ? goldButton("New game", "rvNew", 88)
      : icon("arrow-counter-clockwise", "rvNew", "New game", false, undefined, g.ask ? { background: YELLOW, color: BJ_INK } : {})];
  return page(top, grid(8, "rvTap", i => {
    const legal = !g.over && rvFlips(b, i, 1).length > 0;
    const node = ZStack({ width: 36, height: 36, background: "#FFFFFF24", border: EDGE },
      b[i] ? rvDisc(b[i], 28) : legal ? Circle({ fill: YELLOW, width: 10, height: 10 }) : null,
      g.l === i ? Circle({ stroke: YELLOW, lineWidth: 2.5, width: 33, height: 33 }) : null);
    return [node, legal ? "Empty, play here" : null];
  }));
}

const BJ_ACTIONS = ["bjGame", "bjClaimDay", "bjBet", "bjPlay", "bjDrillNext", "bjDrillAnswer", "bjShow"];
const PK_ACTIONS = ["pkBet", "pkPlay", "pkDrillNext", "pkDrillAnswer"];
const CARD_ACTIONS = BJ_ACTIONS.concat(PK_ACTIONS);
const cardGame = s => s.game === "bj" || s.game === "pk";
const HUB_ACTIONS = ["sdTap", "sdNum", "sdLevel", "sdClear", "sdNew", "rvTap", "rvNew"];
// a card tap from an old picture does nothing on the menu, Sudoku or Reversi; a Blackjack tap also nothing at Poker
const away = s => s.game === "menu" || s.game === "sd" || s.game === "rv";
const notBj = s => s.game === "pk" || away(s);
// the picture of the large size. The iPad shows the same
function phone(ctx) {
  const game = ctx.state.game;
  if (game === "menu") return menu(ctx);
  if (game === "sd") return sudoku(ctx);
  if (game === "rv") return reversi(ctx);
  return cardGame(ctx.state) ? bjLarge(ctx) : large(ctx);
}

widget = {
  layout: 2,
  initialState: Object.assign(fresh(), { game: null, wallet: null, bj: null, drill: null, bjView: null, pk: null, pkDrill: null, from: null, sd: null, rv: null }),
  render(ctx) {
    if (ctx.family === "small") return small(ctx);
    if (ctx.family === "medium") return medium(ctx);
    if (ctx.family === "large") return phone(ctx);
    // iPad: the large picture in the middle, on the same ground
    return VStack(root, VStack({ width: 342, height: 358 }, phone({ ...ctx, family: "large", width: 342, height: 358 })));
  },
  // the claim button shows at the new Bangkok day
  timeline: ctx => [{ at: bjNextMidnight(ctx.now), state: {} }],
  extraWide: ctx => widget.render(ctx),
  leftOut: { small: ["hint", "tap", ...CARD_ACTIONS, ...HUB_ACTIONS], medium: ["hint", "tap", ...CARD_ACTIONS, ...HUB_ACTIONS], large: ["playPick", "other"], extraLarge: ["playPick", "other"] },
  actions: {
    tap(ctx, args) {
      const s = ctx.state, i = args.i;
      if (s.over) return;
      if (s.sel !== null && s.targets.some(t => t[0] === i)) { play(s, s.sel, i); return; }
      s.hint = false;
      if (s.sel === i) { s.sel = null; s.targets = []; return; }
      select(s, i);
    },
    playPick(ctx) {
      const s = ctx.state, c = s.cands[s.pick];
      if (!s.over && c) play(s, c[0], c[1]);
    },
    other(ctx) {
      const s = ctx.state;
      if (s.cands.length) s.pick = (s.pick + 1) % s.cands.length;
      s.sel = null; s.targets = [];
    },
    hint(ctx) {
      const s = ctx.state;
      if (s.over) return;
      // tap again for the next good move
      if (s.hint) s.pick = (s.pick + 1) % s.cands.length;
      s.hint = true; s.sel = null; s.targets = [];
    },
    undo(ctx) {
      const s = ctx.state;
      if (!s.hist.length) {
        if (s.prev) Object.assign(s, s.prev, { prev: null });
        return;
      }
      const h = s.hist[s.hist.length - 1];
      s.hist = s.hist.slice(0, -1);
      s.seen = s.seen.slice(0, s.over && parse(s.fen).w === false ? -1 : -2);
      s.fen = h.fen; s.last = h.last; s.over = null; s.sel = null; s.targets = []; s.hint = false;
      suggest(s);
    },
    newGame(ctx) {
      const s = ctx.state;
      // one "undo" on the fresh board brings the old game back
      const prev = s.hist.length ? { fen: s.fen, sel: null, targets: [], last: s.last, hist: s.hist, seen: s.seen, over: s.over, cands: s.cands, pick: 0, hint: false } : s.prev;
      Object.assign(s, fresh(), { prev });
    },
    // Card games, menu, Sudoku, Reversi. Each action checks that its tap still makes sense, else it changes nothing
    // the only action that changes the game
    bjGame(ctx, args) {
      const s = ctx.state, to = args.to;
      if (to === "chess") { if (s.game) s.game = "chess"; }
      else if (to === "bj" || to === "pk") { if (s.game !== to || s.bjView) { s.game = to; s.bjView = null; } }
      else if (to === "menu") {
        if (s.game === "menu") return;
        s.from = s.game || "chess"; s.game = "menu";
        // leaving takes an open question back
        if (s.sd) delete s.sd.ask;
        if (s.rv) delete s.rv.ask;
      } else if (to === "sd") { s.game = "sd"; s.sd = sdOpen(s.sd); }
      else if (to === "rv") s.game = "rv";
    },
    sdTap(ctx, { i }) {
      const s = ctx.state;
      if (s.game !== "sd") return;
      const sd = sdOpen(s.sd), { z, done } = sdLook(sd);
      if (done || z.g[i] !== "0") return;
      sd.c = sd.c === i ? null : i;
      s.sd = sd;
    },
    sdNum(ctx, { n }) {
      const s = ctx.state;
      if (s.game !== "sd" || !s.sd || s.sd.c === null) return;
      const sd = sdOpen(s.sd), z = sd.p[sd.l], c = sd.c, v = String(n);
      // the number that stands there already is the Erase key
      z.e = z.e.slice(0, c) + (z.e[c] === v ? "0" : v) + z.e.slice(c + 1);
      sd.c = null;
      s.sd = sd;
    },
    sdLevel(ctx) {
      const s = ctx.state;
      if (s.game === "sd") s.sd = sdOpen(s.sd, ((s.sd ? s.sd.l : 0) + 1) % 3);
    },
    // the first tap asks, the second clears
    sdClear(ctx) {
      const s = ctx.state;
      if (s.game !== "sd") return;
      const sd = sdOpen(s.sd), { z, done } = sdLook(sd);
      if (done || sd.c !== null || z.e === SD_EMPTY) return;
      if (s.sd.ask) z.e = SD_EMPTY; else sd.ask = true;
      s.sd = sd;
    },
    sdNew(ctx) {
      const s = ctx.state;
      if (s.game !== "sd") return;
      const sd = sdOpen(s.sd), { z, done } = sdLook(sd);
      if (!done) return;
      sd.p[sd.l] = sdFresh(sd.l, z.n + 1);
      s.sd = sd;
    },
    rvTap(ctx, { i }) {
      const s = ctx.state;
      if (s.game !== "rv") return;
      const next = rvPlay(s.rv || rvFresh(), i);
      if (next) s.rv = next;
    },
    // a round in play is asked about once
    rvNew(ctx) {
      const s = ctx.state, g = s.rv;
      if (s.game !== "rv" || !g || g.b === RV_START) return;
      if (rvInPlay(g) && !g.ask) g.ask = true;
      else s.rv = rvFresh();
    },
    bjClaimDay(ctx) {
      const s = ctx.state, r = s.bjView || away(s) ? { ok: false } : bjClaim(s.wallet, s.bj, ctx.now, s.pk);
      if (r.ok) { s.wallet = r.wallet; s.bj = r.bj; }
    },
    bjBet(ctx, args) {
      const s = ctx.state;
      if (notBj(s) || s.bjView || (args.n !== undefined && args.n !== s.wallet?.day?.hands)) return;
      const r = bjDeal(s.wallet, s.bj, args.stake, ctx.now, Math.random, s.pk);
      if (r.ok) { s.wallet = r.wallet; s.bj = r.bj; }
    },
    bjPlay(ctx, args) {
      const s = ctx.state;
      if (notBj(s) || s.bjView || (args.n !== undefined && args.n !== bjStamp(s))) return;
      const r = bjMove(s.wallet, s.bj, args.move, ctx.now, Math.random);
      if (r.ok) { s.wallet = r.wallet; s.bj = r.bj; }
    },
    bjDrillNext(ctx) {
      const s = ctx.state;
      if (!notBj(s) && s.bjView === "practice" && s.drill?.h?.move) s.drill = bjPick(s.drill, Math.random);
    },
    bjDrillAnswer(ctx, args) {
      const s = ctx.state;
      if (notBj(s) || s.bjView !== "practice" || !s.drill || (args.n !== undefined && args.n !== s.drill.n)) return;
      const r = bjAnswer(s.drill, args.move, Math.random);
      if (r.ok !== null) s.drill = r.drill;
    },
    bjShow(ctx, args) {
      const s = ctx.state;
      if (away(s)) return;
      if (args.to === "practice") {
        if (s.bjView === "practice") return;
        s.bjView = "practice";
        // each game starts only its own drill
        if (s.game === "pk") { if (!s.pkDrill?.h || s.pkDrill.h.move) s.pkDrill = pkPick(s.pkDrill, pkRandom()); }
        else if (!s.drill?.h || s.drill.h.move) s.drill = bjPick(s.drill, Math.random);
      } else if (args.to === "stats") s.bjView = "stats";
      else if (s.bjView) s.bjView = null;
    },
    pkBet(ctx, args) {
      const s = ctx.state;
      if (s.game !== "pk" || s.bjView || (args.n !== undefined && args.n !== s.wallet?.day?.hands)) return;
      const r = pkDeal(s.wallet, s.bj, s.pk, ctx.now, Math.random);
      if (r.ok) { s.wallet = r.wallet; s.pk = r.pk; }
    },
    pkPlay(ctx, args) {
      const s = ctx.state;
      if (s.game !== "pk" || s.bjView || (args.n !== undefined && args.n !== pkStamp(s))) return;
      const r = pkMove(s.wallet, s.pk, args.move, ctx.now, Math.random, s.bj);
      if (r.ok) { s.wallet = r.wallet; s.pk = r.pk; }
    },
    pkDrillNext(ctx) {
      const s = ctx.state;
      if (s.game === "pk" && s.bjView === "practice" && s.pkDrill?.h?.move) s.pkDrill = pkPick(s.pkDrill, pkRandom());
    },
    pkDrillAnswer(ctx, args) {
      const s = ctx.state;
      if (s.game !== "pk" || s.bjView !== "practice" || !s.pkDrill || (args.n !== undefined && args.n !== s.pkDrill.n)) return;
      const r = pkAnswer(s.pkDrill, args.move, Math.random);
      if (r.ok !== null) s.pkDrill = r.drill;
    },
  },
  lockScreen: {
    circular: ctx => VStack({ spacing: 0 },
      Icon(ctx.state.over ? "flag" : "star", { font: 18, style: "fill" }),
      Text(ctx.state.over ? "Over" : "Move", { ...ONE, minScale: .6 })),
    rectangular: ctx => VStack({ align: "leading", spacing: 0, ...LEFT },
      Text(status(ctx.state), { ...BIG, lineLimit: 1, minScale: .6 }),
      Text(points(ctx.state).text, { font: 15, lineLimit: 1, minScale: .6 })),
    inline: ctx => Text("Chess: " + status(ctx.state), { lineLimit: 1 }),
  },
};
