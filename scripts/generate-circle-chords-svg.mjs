// 一度きりのジオメトリ計算スクリプト。
// 1) 円に3本の弦（ID:5185用）を引いた配置を探す。
// 2) その3本はそのまま維持し、4本目の弦（ID:5186用、オレンジ）を追加した配置を探す
//    （2問の図の見た目に連続性を持たせるため）。
// 各配置についてグリッドサンプリング（符号ベクトルによる領域分類）で領域重心を求める。
// 出力結果を src/components/CircleChordsDiagram.tsx に手で貼り付けて使う（実行時計算はしない）。
const CX = 100, CY = 100, R = 90;

function pointOnCircle(deg) {
  const rad = (deg * Math.PI) / 180;
  return [CX + R * Math.cos(rad), CY + R * Math.sin(rad)];
}

function intersect([[x1, y1], [x2, y2]], [[x3, y3], [x4, y4]]) {
  const d = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
  if (Math.abs(d) < 1e-9) return null;
  const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / d;
  return [x1 + t * (x2 - x1), y1 + t * (y2 - y1)];
}

function lineSign([x1, y1], [x2, y2], [px, py]) {
  return (x2 - x1) * (py - y1) - (y2 - y1) * (px - x1);
}

function allIntersections(chords) {
  const pts = [];
  for (let i = 0; i < chords.length; i++) {
    for (let j = i + 1; j < chords.length; j++) {
      const p = intersect(chords[i], chords[j]);
      if (!p) return null;
      const dist = Math.hypot(p[0] - CX, p[1] - CY);
      if (dist > R - 5) return null;
      pts.push(p);
    }
  }
  return pts;
}

function minGap(pts) {
  let g = Infinity;
  for (let i = 0; i < pts.length; i++)
    for (let j = i + 1; j < pts.length; j++) g = Math.min(g, Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]));
  return g;
}

function regionsAndCentroids(chords) {
  const groups = new Map();
  const STEP = 0.5;
  for (let x = CX - R; x <= CX + R; x += STEP) {
    for (let y = CY - R; y <= CY + R; y += STEP) {
      const dx = x - CX, dy = y - CY;
      if (dx * dx + dy * dy >= (R - 1) * (R - 1)) continue;
      const key = chords.map((c) => (lineSign(c[0], c[1], [x, y]) > 0 ? 1 : 0)).join("");
      const g = groups.get(key) || { sx: 0, sy: 0, count: 0 };
      g.sx += x;
      g.sy += y;
      g.count += 1;
      groups.set(key, g);
    }
  }
  return [...groups.values()].filter((g) => g.count > 30).map((g) => [g.sx / g.count, g.sy / g.count]);
}

function round1(p) {
  return [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10];
}

function findThreeChords(trials = 20000) {
  let best = null;
  for (let t = 0; t < trials; t++) {
    const n = 3;
    const base = 360 / (2 * n);
    const angles = [];
    let acc = Math.random() * 360;
    for (let i = 0; i < 2 * n; i++) {
      angles.push(acc);
      acc += base * (0.6 + Math.random() * 0.8);
    }
    const pts = angles.map(pointOnCircle);
    const chords = [];
    for (let i = 0; i < n; i++) chords.push([pts[i], pts[i + n]]);
    const inter = allIntersections(chords);
    if (!inter) continue;
    const gap = minGap(inter);
    if (gap < 12) continue;
    if (best === null || gap > best.gap) best = { chords, gap };
  }
  return best;
}

function findFourthChord(chords3, trials = 40000) {
  let best = null;
  for (let t = 0; t < trials; t++) {
    const a1 = Math.random() * 360;
    const a2 = (a1 + 60 + Math.random() * 240) % 360; // 反対側寄りにランダム
    const chord4 = [pointOnCircle(a1), pointOnCircle(a2)];
    const all = [...chords3, chord4];
    const inter = allIntersections(all);
    if (!inter || inter.length !== 6) continue; // 3+3=6交点（4C2）
    const gap = minGap(inter);
    if (gap < 12) continue;
    if (best === null || gap > best.gap) best = { chord4, gap };
  }
  return best;
}

const three = findThreeChords();
if (!three) {
  console.log("3本の配置が見つかりませんでした");
} else {
  const centroids3 = regionsAndCentroids(three.chords);
  centroids3.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  console.log(`\n=== 3本（min gap=${three.gap.toFixed(1)}, 領域数=${centroids3.length}） ===`);
  console.log("chords:", JSON.stringify(three.chords.map((c) => c.map(round1))));
  console.log("labels:", JSON.stringify(centroids3.map((p) => [Math.round(p[0]), Math.round(p[1])])));

  const four = findFourthChord(three.chords);
  if (!four) {
    console.log("4本目の配置が見つかりませんでした");
  } else {
    const allChords = [...three.chords, four.chord4];
    const centroids4 = regionsAndCentroids(allChords);
    centroids4.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    console.log(`\n=== 4本（4本目 min gap=${four.gap.toFixed(1)}, 領域数=${centroids4.length}） ===`);
    console.log("4本目のchord:", JSON.stringify(four.chord4.map(round1)));
    console.log("labels:", JSON.stringify(centroids4.map((p) => [Math.round(p[0]), Math.round(p[1])])));
  }
}
