import fs from "node:fs";

const rows = [
  {
    hook: "電卓なしで一瞬で解ける？□×□の逆算",
    question: "□×□＋44＝125　□に入る数はいくつ？",
    answer: "9",
    script:
      "44を右辺に移動すると□×□＝81。81は9×9だから、□は9。2乗の形を見たら、まず引き算して平方数を作れないか疑うのがコツです。",
  },
  {
    hook: "0.75の掛け算、逆算できる？",
    question: "□×0.75＝15　□に入る数はいくつ？",
    answer: "20",
    script:
      "0.75は4分の3のこと。□×3/4＝15なので、両辺を4/3倍すると□＝15×4/3＝20。小数の掛け算は分数に変換すると逆算が一気に楽になります。",
  },
  {
    hook: "カッコの中身、一瞬で求められる？",
    question: "50÷（□－8）＝5　□に入る数はいくつ？",
    answer: "18",
    script:
      "50÷◯＝5なら◯は10。かっこの中身をまるごと1つの数とみなすと□－8＝10、つまり□＝18。かっこは分解せず、そのまま1つの数として逆算するのがコツです。",
  },
  {
    hook: "文字で置くだけで秒殺できる価格パズル",
    question:
      "商品D・E・FについてDはEの2倍の価格、FはEより300円安い、DはFより1200円高いとわかっている。商品Eの価格はいくら？",
    answer: "900円",
    script:
      "Eの価格をeとおくとD＝2e、F＝e－300。DがFより1200円高いので2e－(e－300)＝1200。整理するとe＋300＝1200、e＝900円。文字で置いて式を1本にまとめるのが最速ルートです。",
  },
  {
    hook: "順位パズルは条件を1本につなげるだけ",
    question:
      "A・B・C・Dの4人が徒競走をした。AはBより先にゴールし、CはAより先にゴールした。DはBより後にゴールした。必ず正しいといえるのはどれか。",
    answer: "Cは Bより先にゴールした",
    script:
      "C→A→B（Cが先・Aが次・Bが後）と、B→D（Dはbより後）をつなげると、C→A→B→Dの順に確定します。だからCは必ずBより先。バラバラの条件は1本の鎖につなげるのがコツです。",
  },
];

const header = ["フック", "問題文", "答え", "解説（15秒）"];

function csvEscape(s) {
  return `"${String(s).replace(/"/g, '""')}"`;
}

const lines = [header.map(csvEscape).join(",")];
for (const r of rows) {
  lines.push([r.hook, r.question, r.answer, r.script].map(csvEscape).join(","));
}

// CanvaのCSV一括作成やExcelでの文字化けを避けるためBOM付きUTF-8で出力
const csv = "﻿" + lines.join("\r\n") + "\r\n";
fs.writeFileSync("short_videos.csv", csv, "utf-8");
console.log("written short_videos.csv, rows:", rows.length);
