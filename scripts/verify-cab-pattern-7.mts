// cab_pattern_practice_7.html の「増減パターン」問題(23〜30)について、
// パネル・選択肢に実際に描画された図形の個数を色別に自動集計し、
// 解説文が主張する数列と食い違っていないかを機械的に検証する（投入はしない、検証専用）。
import { readFileSync } from "node:fs";

const SOURCE = "C:/Users/Keisuke Fukui/Downloads/cab_pattern_practice_7.html";
const html = readFileSync(SOURCE, "utf8");

const problemPattern =
  /<div class="problem-head"><span class="qnum">問題(\d+)<\/span>(<span class="badge-adv">応用<\/span>)?<\/div>\s*<div class="panels">([\s\S]*?)<\/div>\s*<div class="choices">([\s\S]*?)<\/div>\s*<details><summary>[^<]*<\/summary><div class="answer-body">解答:<span class="ans">([A-E])<\/span><br>([\s\S]*?)<\/div><\/details>/g;

function countByColor(svgInner: string | null): Record<string, number> {
  if (svgInner === null) return {};
  const counts: Record<string, number> = {};
  const tagPattern = /<(circle|rect|polygon)\b[^>]*\/>/g;
  for (const tm of svgInner.matchAll(tagPattern)) {
    const tag = tm[0];
    const fillMatch = tag.match(/fill="([^"]*)"/);
    const fill = fillMatch ? fillMatch[1] : "none";
    if (fill === "none") continue; // 輪郭のみは個数パターンでは対象外
    counts[fill] = (counts[fill] ?? 0) + 1;
  }
  return counts;
}

function formatCounts(c: Record<string, number>): string {
  const entries = Object.entries(c);
  if (entries.length === 0) return "0";
  return entries.map(([color, n]) => `${color}:${n}`).join(",");
}

for (const m of html.matchAll(problemPattern)) {
  const num = Number(m[1]);
  if (num < 23 || num > 30) continue; // 増減パターンのみ検証
  const panelsHtml = m[3];
  const choicesHtml = m[4];
  const correctLabel = m[5];
  const explanation = m[6].replace(/<br\s*\/?>/g, "").trim();

  const panels: (string | null)[] = [];
  const panelPattern = /<div class="pbox( qmark)?">(?:<svg width="90" height="90">([\s\S]*?)<\/svg>)?\?*<\/div>/g;
  for (const pm of panelsHtml.matchAll(panelPattern)) {
    panels.push(pm[1] ? null : pm[2]);
  }

  const choices: { label: string; counts: Record<string, number> }[] = [];
  const choicePattern =
    /<div class="choice"><div class="choice-label">([A-E])<\/div><div class="cbox"><svg width="90" height="90">([\s\S]*?)<\/svg><\/div><\/div>/g;
  for (const cm of choicesHtml.matchAll(choicePattern)) {
    choices.push({ label: cm[1], counts: countByColor(cm[2]) });
  }

  console.log(`\n=== 問題${num} (解答:${correctLabel}) ===`);
  console.log(`解説: ${explanation}`);
  panels.forEach((p, i) => {
    const label = i === 2 ? "?(空欄)" : `panel${i + 1}`;
    console.log(`  ${label}: ${p === null ? "(空欄)" : formatCounts(countByColor(p))}`);
  });
  choices.forEach((c) => {
    console.log(`  選択肢${c.label}${c.label === correctLabel ? "(解答)" : ""}: ${formatCounts(c.counts)}`);
  });
}
