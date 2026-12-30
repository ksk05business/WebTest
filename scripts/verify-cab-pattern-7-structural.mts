import { readFileSync } from "node:fs";
const SOURCE = "C:/Users/Keisuke Fukui/Downloads/cab_pattern_practice_7.html";
const html = readFileSync(SOURCE, "utf8");
const problemPattern =
  /<div class="problem-head"><span class="qnum">問題(\d+)<\/span>(<span class="badge-adv">応用<\/span>)?<\/div>\s*<div class="panels">([\s\S]*?)<\/div>\s*<div class="choices">([\s\S]*?)<\/div>\s*<details><summary>[^<]*<\/summary><div class="answer-body">解答:<span class="ans">([A-E])<\/span><br>([\s\S]*?)<\/div><\/details>/g;

let count = 0;
for (const m of html.matchAll(problemPattern)) {
  count++;
  const num = Number(m[1]);
  const panelsHtml = m[3];
  const choicesHtml = m[4];
  const correctLabel = m[5];

  const panelPattern = /<div class="pbox( qmark)?">(?:<svg width="90" height="90">([\s\S]*?)<\/svg>)?\?*<\/div>/g;
  const panels = [...panelsHtml.matchAll(panelPattern)];

  const choicePattern =
    /<div class="choice"><div class="choice-label">([A-E])<\/div><div class="cbox"><svg width="90" height="90">([\s\S]*?)<\/svg><\/div><\/div>/g;
  const choices = [...choicesHtml.matchAll(choicePattern)].map((c) => ({ label: c[1], svg: c[2] }));

  const issues: string[] = [];
  if (panels.length !== 5) issues.push(`panels=${panels.length} (expected 5)`);
  if (choices.length !== 5) issues.push(`choices=${choices.length} (expected 5)`);
  if (!choices.some((c) => c.label === correctLabel)) issues.push(`correctLabel ${correctLabel} not found among choices`);
  const svgCounts = new Map<string, string[]>();
  for (const c of choices) {
    const arr = svgCounts.get(c.svg) ?? [];
    arr.push(c.label);
    svgCounts.set(c.svg, arr);
  }
  for (const [, labels] of svgCounts) {
    if (labels.length > 1) issues.push(`duplicate choice content among ${labels.join(",")}`);
  }
  if (issues.length > 0) {
    console.log(`問題${num}: ${issues.join(" / ")}`);
  }
}
console.log(`\n検査した問題数: ${count}`);
