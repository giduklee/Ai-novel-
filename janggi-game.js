/* 병마용 장기 — 게임 엔진 (DOM 없음)
 * 한국 장기 정식 규칙: 궁/사 궁성, 차 궁성 대각선, 포(뛰어넘기·포 못 넘음),
 * 마/상 멱, 졸·병, 자살수 금지, 빅장(마주보기) 금지, 외통수 판정.
 * 보드: 9열 x 10행, index = y * 9 + x. 값 0=빈칸, 1~7=한(漢), 11~17=초(楚).
 */
(function (global) {
  'use strict';

  var HAN = 0, CHO = 1, N = 90;
  var G = 1, A = 2, E = 3, M = 4, R = 5, C = 6, P = 7;

  var VAL = { 1: 0, 2: 3, 3: 3, 4: 5, 5: 13, 6: 7, 7: 2 };   // 점수 기준
  var PV = { 1: 60000, 2: 30, 3: 32, 4: 50, 5: 130, 6: 70, 7: 20 }; // 탐색용 가치
  var INF = 1e9, MATE = 1e7;

  // 궁성: side 0=한(아래 y7~9), 1=초(위 y0~2)
  var PAL = [{ x0: 3, x1: 5, y0: 7, y1: 9 }, { x0: 3, x1: 5, y0: 0, y1: 2 }];

  var SETUPS = [
    { id: 'msms', name: '마상마상', alias: '안상', order: [M, E, M, E] },
    { id: 'smsm', name: '상마상마', alias: '바깥상', order: [E, M, E, M] },
    { id: 'mssm', name: '마상상마', alias: '왼상', order: [M, E, E, M] },
    { id: 'smms', name: '상마마상', alias: '오른상', order: [E, M, M, E] }
  ];
  var SETUP_BY_ID = {};
  SETUPS.forEach(function (s) { SETUP_BY_ID[s.id] = s; });

  function ix(x, y) { return y * 9 + x; }
  function xOf(i) { return i % 9; }
  function yOf(i) { return (i - (i % 9)) / 9; }
  function sideOf(v) { return v === 0 ? -1 : (v >= 11 ? CHO : HAN); }
  function typeOf(v) { return v >= 11 ? v - 10 : v; }
  function inPalace(x, y, side) {
    var p = PAL[side];
    return x >= p.x0 && x <= p.x1 && y >= p.y0 && y <= p.y1;
  }
  function isCorner(x, y, side) {
    var p = PAL[side];
    return (x === p.x0 || x === p.x1) && (y === p.y0 || y === p.y1);
  }
  function centerOf(side) { return side === HAN ? ix(4, 8) : ix(4, 1); }

  // 궁성 대각선 4줄 (초 2줄, 한 2줄)
  var DIAG = [
    [ix(3, 0), ix(4, 1), ix(5, 2)],
    [ix(5, 0), ix(4, 1), ix(3, 2)],
    [ix(3, 7), ix(4, 8), ix(5, 9)],
    [ix(5, 7), ix(4, 8), ix(3, 9)]
  ];
  var DIAG_AT = [];
  for (var di = 0; di < N; di++) DIAG_AT.push([]);
  DIAG.forEach(function (line) {
    line.forEach(function (sq, k) { DIAG_AT[sq].push([line, k]); });
  });

  /* ---------- 초기 배치 ---------- */

  function backRank(id) {
    var s = SETUP_BY_ID[id] || SETUPS[0];
    var o = s.order;
    return [R, o[0], o[1], A, G, A, o[2], o[3], R];
  }

  function placeSide(bd, side, setupId) {
    var base = side === HAN ? 0 : 10;
    var backY = side === HAN ? 9 : 0;
    var cannonY = side === HAN ? 7 : 2;
    var pawnY = side === HAN ? 6 : 3;
    var rank = backRank(setupId);
    for (var x = 0; x < 9; x++) bd[ix(x, backY)] = base + rank[x];
    bd[ix(1, cannonY)] = base + C;
    bd[ix(7, cannonY)] = base + C;
    [0, 2, 4, 6, 8].forEach(function (px) { bd[ix(px, pawnY)] = base + P; });
  }

  function newBoard(setupCho, setupHan) {
    var bd = new Int8Array(N);
    placeSide(bd, HAN, setupHan || 'msms');
    placeSide(bd, CHO, setupCho || 'msms');
    return bd;
  }

  /* ---------- 수 생성 ---------- */

  function pushMove(out, bd, side, from, tx, ty) {
    if (tx < 0 || tx > 8 || ty < 0 || ty > 9) return;
    var to = ty * 9 + tx, v = bd[to];
    if (v !== 0 && sideOf(v) === side) return;
    out.push(from * 90 + to);
  }

  function genPalaceStep(bd, side, from, x, y, out) {
    if (!inPalace(x, y, side)) return;   // 궁·사는 궁성 밖으로 나가지 않는다
    var d, tx, ty;
    var orth = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (d = 0; d < 4; d++) {
      tx = x + orth[d][0]; ty = y + orth[d][1];
      if (!inPalace(tx, ty, side)) continue;
      pushMove(out, bd, side, from, tx, ty);
    }
    var cen = centerOf(side);
    var hereCenter = (from === cen);
    var hereCorner = isCorner(x, y, side);
    var diag = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
    for (d = 0; d < 4; d++) {
      tx = x + diag[d][0]; ty = y + diag[d][1];
      if (!inPalace(tx, ty, side)) continue;
      var to = ix(tx, ty);
      if ((hereCenter && isCorner(tx, ty, side)) || (hereCorner && to === cen)) {
        pushMove(out, bd, side, from, tx, ty);
      }
    }
  }

  function genSlide(bd, side, from, x, y, out) {
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (var d = 0; d < 4; d++) {
      var tx = x + dirs[d][0], ty = y + dirs[d][1];
      while (tx >= 0 && tx <= 8 && ty >= 0 && ty <= 9) {
        var to = ty * 9 + tx, v = bd[to];
        if (v === 0) out.push(from * 90 + to);
        else { if (sideOf(v) !== side) out.push(from * 90 + to); break; }
        tx += dirs[d][0]; ty += dirs[d][1];
      }
    }
    // 궁성 대각선
    var rays = DIAG_AT[from];
    for (var r = 0; r < rays.length; r++) {
      var line = rays[r][0], k = rays[r][1];
      for (var dir = -1; dir <= 1; dir += 2) {
        var j = k + dir;
        while (j >= 0 && j <= 2) {
          var sq = line[j], vv = bd[sq];
          if (vv === 0) out.push(from * 90 + sq);
          else { if (sideOf(vv) !== side) out.push(from * 90 + sq); break; }
          j += dir;
        }
      }
    }
  }

  function cannonJumpTarget(bd, side, from, to, out) {
    var v = bd[to];
    if (v === 0) { out.push(from * 90 + to); return; }
    if (sideOf(v) === side) return;
    if (typeOf(v) === C) return;       // 포는 포를 잡을 수 없다
    out.push(from * 90 + to);
  }

  function genCannon(bd, side, from, x, y, out) {
    var dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (var d = 0; d < 4; d++) {
      var dx = dirs[d][0], dy = dirs[d][1];
      var tx = x + dx, ty = y + dy, screen = -1;
      while (tx >= 0 && tx <= 8 && ty >= 0 && ty <= 9) {
        var to = ty * 9 + tx;
        if (bd[to] !== 0) { screen = to; break; }
        tx += dx; ty += dy;
      }
      if (screen < 0) continue;
      if (typeOf(bd[screen]) === C) continue;   // 포는 포를 넘을 수 없다
      var nx = xOf(screen) + dx, ny = yOf(screen) + dy;
      if (nx < 0 || nx > 8 || ny < 0 || ny > 9) continue;
      cannonJumpTarget(bd, side, from, ny * 9 + nx, out);
    }
    var rays = DIAG_AT[from];
    for (var r = 0; r < rays.length; r++) {
      var line = rays[r][0], k = rays[r][1];
      for (var dir = -1; dir <= 1; dir += 2) {
        var j = k + dir, sc = -1;
        while (j >= 0 && j <= 2) { if (bd[line[j]] !== 0) { sc = j; break; } j += dir; }
        if (sc < 0) continue;
        if (typeOf(bd[line[sc]]) === C) continue;
        var j2 = sc + dir;
        if (j2 < 0 || j2 > 2) continue;
        cannonJumpTarget(bd, side, from, line[j2], out);
      }
    }
  }

  function genHorse(bd, side, from, x, y, out) {
    var orth = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (var d = 0; d < 4; d++) {
      var dx = orth[d][0], dy = orth[d][1];
      var lx = x + dx, ly = y + dy;
      if (lx < 0 || lx > 8 || ly < 0 || ly > 9) continue;
      if (bd[ix(lx, ly)] !== 0) continue;        // 멱
      for (var s = -1; s <= 1; s += 2) {
        var tx = dx !== 0 ? lx + dx : lx + s;
        var ty = dy !== 0 ? ly + dy : ly + s;
        pushMove(out, bd, side, from, tx, ty);
      }
    }
  }

  function genElephant(bd, side, from, x, y, out) {
    var orth = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (var d = 0; d < 4; d++) {
      var dx = orth[d][0], dy = orth[d][1];
      var lx = x + dx, ly = y + dy;
      if (lx < 0 || lx > 8 || ly < 0 || ly > 9) continue;
      if (bd[ix(lx, ly)] !== 0) continue;        // 첫째 멱
      for (var s = -1; s <= 1; s += 2) {
        var ux = dx !== 0 ? dx : s, uy = dy !== 0 ? dy : s;
        var mx = lx + ux, my = ly + uy;
        if (mx < 0 || mx > 8 || my < 0 || my > 9) continue;
        if (bd[ix(mx, my)] !== 0) continue;      // 둘째 멱
        pushMove(out, bd, side, from, mx + ux, my + uy);
      }
    }
  }

  function genPawn(bd, side, from, x, y, out) {
    var fy = side === HAN ? -1 : 1;              // 한은 위로, 초는 아래로
    pushMove(out, bd, side, from, x, y + fy);
    pushMove(out, bd, side, from, x - 1, y);
    pushMove(out, bd, side, from, x + 1, y);
    var ep = PAL[1 - side];
    var dy = y + fy;
    if (dy >= ep.y0 && dy <= ep.y1 && x - 1 >= ep.x0 && x - 1 <= ep.x1) pushMove(out, bd, side, from, x - 1, dy);
    if (dy >= ep.y0 && dy <= ep.y1 && x + 1 >= ep.x0 && x + 1 <= ep.x1) pushMove(out, bd, side, from, x + 1, dy);
  }

  function genMoves(bd, side, out) {
    out = out || [];
    out.length = 0;
    for (var i = 0; i < N; i++) {
      var v = bd[i];
      if (v === 0 || sideOf(v) !== side) continue;
      var t = typeOf(v), x = xOf(i), y = yOf(i);
      if (t === G || t === A) genPalaceStep(bd, side, i, x, y, out);
      else if (t === R) genSlide(bd, side, i, x, y, out);
      else if (t === C) genCannon(bd, side, i, x, y, out);
      else if (t === M) genHorse(bd, side, i, x, y, out);
      else if (t === E) genElephant(bd, side, i, x, y, out);
      else if (t === P) genPawn(bd, side, i, x, y, out);
    }
    return out;
  }

  /* ---------- 장군 / 합법수 ---------- */

  function findKing(bd, side) {
    var k = side === HAN ? 1 : 11;
    for (var i = 0; i < N; i++) if (bd[i] === k) return i;
    return -1;
  }

  function isAttacked(bd, sq, bySide) {
    var ms = genMoves(bd, bySide, []);
    for (var i = 0; i < ms.length; i++) if (ms[i] % 90 === sq) return true;
    return false;
  }

  function inCheck(bd, side) {
    var k = findKing(bd, side);
    if (k < 0) return true;
    return isAttacked(bd, k, 1 - side);
  }

  function kingsFacing(bd) {
    var hk = -1, ck = -1;
    for (var i = 0; i < N; i++) {
      if (bd[i] === 1) hk = i;
      else if (bd[i] === 11) ck = i;
    }
    if (hk < 0 || ck < 0) return false;
    if (xOf(hk) !== xOf(ck)) return false;
    var x = xOf(hk), a = yOf(hk), b = yOf(ck);
    if (a > b) { var t = a; a = b; b = t; }
    for (var y = a + 1; y < b; y++) if (bd[y * 9 + x] !== 0) return false;
    return true;
  }

  function legalMoves(bd, side) {
    var pseudo = genMoves(bd, side, []);
    var b = bd.slice();
    var res = [];
    for (var i = 0; i < pseudo.length; i++) {
      var m = pseudo[i], from = (m - (m % 90)) / 90, to = m % 90;
      var cap = b[to];
      b[to] = b[from]; b[from] = 0;
      if (!inCheck(b, side) && !kingsFacing(b)) res.push(m);
      b[from] = b[to]; b[to] = cap;
    }
    return res;
  }

  function applyMove(bd, m) {
    var from = (m - (m % 90)) / 90, to = m % 90;
    var cap = bd[to];
    bd[to] = bd[from];
    bd[from] = 0;
    return cap;
  }
  function undoMove(bd, m, cap) {
    var from = (m - (m % 90)) / 90, to = m % 90;
    bd[from] = bd[to];
    bd[to] = cap;
  }

  function material(bd, side) {
    var s = 0;
    for (var i = 0; i < N; i++) {
      var v = bd[i];
      if (v !== 0 && sideOf(v) === side) s += VAL[typeOf(v)];
    }
    return s;
  }
  function countPieces(bd, side) {
    var c = 0;
    for (var i = 0; i < N; i++) if (bd[i] !== 0 && sideOf(bd[i]) === side) c++;
    return c;
  }

  /* ---------- AI ---------- */

  var NODES = 0, DEADLINE = 0, TIMEOUT = { timeout: true };
  var POOL = [];
  var nowMs = (typeof performance !== 'undefined' && performance.now)
    ? function () { return performance.now(); }
    : function () { return Date.now(); };

  function evalFor(bd, side) {
    var s = 0;
    for (var i = 0; i < N; i++) {
      var v = bd[i];
      if (v === 0) continue;
      var sd = sideOf(v), t = typeOf(v);
      var val = 0;
      if (t !== G) {
        val = PV[t];
        var x = xOf(i), y = yOf(i);
        if (t === P) {
          val += 6 * (sd === HAN ? (6 - y) : (y - 3));      // 전진 보너스
          if (x === 4) val += 6;                             // 중앙 병
        } else if (t === M || t === E) {
          val += (4 - Math.abs(x - 4)) * 2;                   // 중앙 전개
        } else if (t === R) {
          if (x === 4) val += 4;
        } else if (t === C) {
          if (y < 5 && sd === HAN) val += 5;
          if (y > 4 && sd === CHO) val += 5;
        } else if (t === A) {
          if (i === centerOf(sd)) val += 4;
        }
        // 궁 근처 수비 가산
        if (t !== P) {
          var ky = sd === HAN ? 9 : 0;
          if (Math.abs(y - ky) <= 2 && x >= 2 && x <= 6) val += 2;
        }
      }
      s += (sd === side ? val : -val);
    }
    return s;
  }

  function negamax(bd, side, depth, alpha, beta, ply) {
    if ((++NODES & 255) === 0 && nowMs() > DEADLINE) throw TIMEOUT;
    if (depth <= 0) return evalFor(bd, side);
    var pool = POOL[ply] || (POOL[ply] = []);
    var moves = genMoves(bd, side, pool);
    var n = moves.length;
    if (n === 0) return -MATE + ply;
    var best = -INF, any = false;
    for (var pass = 0; pass < 2; pass++) {
      for (var k = 0; k < n; k++) {
        var m = moves[k], to = m % 90, from = (m - to) / 90;
        var cap = bd[to];
        if (pass === 0 ? cap === 0 : cap !== 0) continue;
        if (cap !== 0 && typeOf(cap) === G) return MATE - ply;   // 상대 궁이 잡히는 국면
        any = true;
        bd[to] = bd[from]; bd[from] = 0;
        var sc = -negamax(bd, 1 - side, depth - 1, -beta, -alpha, ply + 1);
        bd[from] = bd[to]; bd[to] = cap;
        if (sc > best) best = sc;
        if (sc > alpha) alpha = sc;
        if (alpha >= beta) break;
      }
      if (alpha >= beta) break;
    }
    if (!any) return -MATE + ply;
    return best;
  }

  function chooseMove(bd, side, opts) {
    opts = opts || {};
    var level = opts.level || 'normal';
    var legal = legalMoves(bd, side);
    if (!legal.length) return null;
    var maxDepth = level === 'easy' ? 2 : (level === 'hard' ? 4 : 3);
    var budget = opts.budget || (level === 'easy' ? 600 : 1300);
    DEADLINE = nowMs() + budget;
    NODES = 0;
    var scored = legal.map(function (m) { return [m, 0]; });
    var best = legal[0];
    for (var d = 1; d <= maxDepth; d++) {
      var results = [];
      var aborted = false;
      for (var i = 0; i < legal.length; i++) {
        var m = legal[i], to = m % 90, from = (m - to) / 90, cap = bd[to];
        bd[to] = bd[from]; bd[from] = 0;
        var sc;
        try {
          sc = -negamax(bd, 1 - side, d - 1, -INF, INF, 1);
        } catch (e) {
          bd[from] = bd[to]; bd[to] = cap;
          if (e !== TIMEOUT) throw e;
          aborted = true;
          break;
        }
        bd[from] = bd[to]; bd[to] = cap;
        results.push([m, sc]);
      }
      if (aborted || !results.length) break;
      results.sort(function (a, b) { return b[1] - a[1]; });
      scored = results;
      best = results[0][0];
      if (results[0][1] > MATE - 1000) break;          // 승부 확정 수
    }
    if (level === 'easy') {
      var limit = scored[0][1] - 60;
      var pool = scored.filter(function (r) { return r[1] >= limit; }).slice(0, 4);
      if (pool.length > 1) best = pool[Math.floor(Math.random() * pool.length)][0];
    } else {
      var ties = scored.filter(function (r) { return r[1] === scored[0][1]; });
      if (ties.length > 1) best = ties[Math.floor(Math.random() * ties.length)][0];
    }
    return best;
  }

  var API = {
    HAN: HAN, CHO: CHO, N: N,
    G: G, A: A, E: E, M: M, R: R, C: C, P: P,
    VAL: VAL, SETUPS: SETUPS, PAL: PAL,
    ix: ix, xOf: xOf, yOf: yOf, sideOf: sideOf, typeOf: typeOf,
    newBoard: newBoard, backRank: backRank, inPalace: inPalace,
    genMoves: genMoves, legalMoves: legalMoves, applyMove: applyMove, undoMove: undoMove,
    findKing: findKing, isAttacked: isAttacked, inCheck: inCheck, kingsFacing: kingsFacing,
    material: material, countPieces: countPieces, chooseMove: chooseMove, evalFor: evalFor,
    encode: function (from, to) { return from * 90 + to; },
    fromOf: function (m) { return (m - (m % 90)) / 90; },
    toOf: function (m) { return m % 90; }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  global.Janggi = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
