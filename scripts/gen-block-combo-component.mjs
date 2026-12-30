import fs from "node:fs";

const q9 = JSON.parse(fs.readFileSync("scripts/blog-block-combo-q9.json", "utf-8"));
const q10 = JSON.parse(fs.readFileSync("scripts/blog-block-combo-q10.json", "utf-8"));

function esc(s) {
  return s.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${");
}

function buildChoicesGrid(choices) {
  const PIECE_W = 130;
  const PIECE_H = 170;
  const PLUS_W = 36;
  const LABEL_H = 28;
  const CELL_W = PIECE_W * 2 + PLUS_W;
  const CELL_H = LABEL_H + PIECE_H;
  const PAD = 16;
  const GAP = 20;
  const TOTAL_W = PAD * 2 + CELL_W * 2 + GAP;
  const TOTAL_H = PAD * 2 + CELL_H * 2 + GAP;

  function nested(inner, viewBox, x, y, w, h) {
    return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${viewBox}">${inner}</svg>`;
  }

  let body = "";
  choices.forEach((c, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x0 = PAD + col * (CELL_W + GAP);
    const y0 = PAD + row * (CELL_H + GAP);
    const vb1 = c.piece1Svg.match(/viewBox="([^"]+)"/)[1];
    const inner1 = c.piece1Svg.replace(/<svg[^>]*>/, "").replace(/<\/svg>$/, "");
    const vb2 = c.piece2Svg.match(/viewBox="([^"]+)"/)[1];
    const inner2 = c.piece2Svg.replace(/<svg[^>]*>/, "").replace(/<\/svg>$/, "");

    body += `<text x="${x0 + CELL_W / 2}" y="${y0 + 19}" font-size="17" font-weight="bold" text-anchor="middle" fill="#154a52" font-family="Hiragino Kaku Gothic ProN, Yu Gothic, sans-serif">${c.label}</text>`;
    body += nested(inner1, vb1, x0, y0 + LABEL_H, PIECE_W, PIECE_H);
    body += `<text x="${x0 + PIECE_W + PLUS_W / 2}" y="${y0 + LABEL_H + PIECE_H / 2 + 7}" font-size="22" text-anchor="middle" fill="#888">＋</text>`;
    body += nested(inner2, vb2, x0 + PIECE_W + PLUS_W, y0 + LABEL_H, PIECE_W, PIECE_H);
    body += `<rect x="${x0 - 6}" y="${y0}" width="${CELL_W + 12}" height="${CELL_H + 6}" fill="none" stroke="#ddd" stroke-width="1.5" rx="8"/>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${TOTAL_W} ${TOTAL_H}" width="${TOTAL_W}" height="${TOTAL_H}"><rect x="0" y="0" width="${TOTAL_W}" height="${TOTAL_H}" fill="#fafafa"/>${body}</svg>`;
}

const q9Grid = buildChoicesGrid(q9.choices);
const q10Grid = buildChoicesGrid(q10.choices);

let out = "";
out += "// ブロックの組み合わせ記事用の図解。実際にDBへ投入した「ブロックの組み合わせ」問題\n";
out += "// （scripts/insert-tgweb-setsudanmen-kumiawase.sql投入時と同じソースHTML、Q9/Q10）のSVGをそのまま流用。\n";
out += "// choices（A〜Dの2ピース組み合わせを2x2グリッドに並べた合成図）と、assembled（正解の2ピースが\n";
out += "// 実際に噛み合って直方体になった状態を色分けして示す解説図）の2種類を提供する。\n";
out += "// 静的な自社作成SVG文字列（ユーザー入力ではない）をdangerouslySetInnerHTMLで描画する。\n";
out += "const DIAGRAMS: Record<string, { choices: string; assembled: string }> = {\n";
out += "  q9: {\n";
out += "    choices: `" + esc(q9Grid) + "`,\n";
out += "    assembled: `" + esc(q9.assembledSvg) + "`,\n";
out += "  },\n";
out += "  q10: {\n";
out += "    choices: `" + esc(q10Grid) + "`,\n";
out += "    assembled: `" + esc(q10.assembledSvg) + "`,\n";
out += "  },\n";
out += "};\n\n";
out += "export function BlockComboDiagram({\n";
out += "  example,\n";
out += "  view,\n";
out += "}: {\n";
out += '  example: "q9" | "q10";\n';
out += '  view: "choices" | "assembled";\n';
out += "}) {\n";
out += "  const d = DIAGRAMS[example];\n";
out += '  const svg = view === "assembled" ? d.assembled : d.choices;\n';
out += '  const maxW = view === "assembled" ? "220px" : "520px";\n';
out += "  return (\n";
out += "    <div\n";
out += '      className="mx-auto my-4 w-full [&>svg]:h-auto [&>svg]:w-full"\n';
out += "      style={{ maxWidth: maxW }}\n";
out += "      dangerouslySetInnerHTML={{ __html: svg }}\n";
out += "    />\n";
out += "  );\n";
out += "}\n";

fs.writeFileSync("src/components/BlockComboDiagram.tsx", out);
console.log("written, bytes:", out.length);
