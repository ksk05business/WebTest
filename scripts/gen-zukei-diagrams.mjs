import fs from "node:fs";

const base =
  "C:/Users/KEISUK~1/AppData/Local/Temp/claude/C--Users-Keisuke-Fukui/e49d466b-d484-46d9-a1f0-3f5a4eb60ae1/scratchpad/";
const images = JSON.parse(fs.readFileSync(base + "q_images_decoded.json", "utf-8"));

function esc(s) {
  return s.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${");
}

function writeComponent({ fileName, componentName, comment, variants }) {
  let out = `// ${comment}\n`;
  out += "// 静的な自社作成SVG文字列（ユーザー入力ではない）をdangerouslySetInnerHTMLで描画する。\n";
  out += "const DIAGRAMS: Record<string, string> = {\n";
  for (const [key, id] of Object.entries(variants)) {
    out += `  ${key}: \`${esc(images[id])}\`,\n`;
  }
  out += "};\n\n";
  out += `export function ${componentName}({ variant }: { variant: ${Object.keys(variants)
    .map((k) => `"${k}"`)
    .join(" | ")} }) {\n`;
  out += "  return (\n";
  out += "    <div\n";
  out += '      className="mx-auto my-4 w-full max-w-xs [&>svg]:h-auto [&>svg]:w-full"\n';
  out += "      dangerouslySetInnerHTML={{ __html: DIAGRAMS[variant] }}\n";
  out += "    />\n";
  out += "  );\n";
  out += "}\n";
  fs.writeFileSync(`src/components/${fileName}`, out);
  console.log("written", fileName, out.length, "bytes");
}

writeComponent({
  fileName: "NuriwakeDiagram.tsx",
  componentName: "NuriwakeDiagram",
  comment:
    "「塗り分け」記事用の図解。実際にDBへ投入済みの問題（id:2071-2074）のSVGをそのまま流用し、\n// 領域の隣接構造（鎖状／輪状／中心型／2つの三角形）を示す。",
  variants: { chain: 2071, cycle: 2072, star: 2073, twinTriangle: 2074 },
});

writeComponent({
  fileName: "TsumikiDiagram.tsx",
  componentName: "TsumikiDiagram",
  comment:
    "「積み木の個数」記事用の図解。実際にDBへ投入済みの問題（id:5207,5208）のSVGをそのまま流用し、\n// 真上から見た段数の図、および真上から見た図（×）＋正面から見た図（最大段数）を示す。",
  variants: { grid: 5207, topFront: 5208 },
});

writeComponent({
  fileName: "KumiawaseDiagram.tsx",
  componentName: "KumiawaseDiagram",
  comment:
    "「図形の組み合わせ」記事用の図解。実際にDBへ投入済みの問題（id:2067,2068）のSVGをそのまま流用し、\n// 直角二等辺三角形1枚の角度と、2枚を組み合わせた例を示す。",
  variants: { singlePiece: 2067, twoPieces: 2068 },
});

writeComponent({
  fileName: "KoudoNuriwakeDiagram.tsx",
  componentName: "KoudoNuriwakeDiagram",
  comment:
    "「高難度の塗り分け・敷き詰め」記事用の図解。実際にDBへ投入済みの問題（id:5213）のSVGを流用する\n// （直角三角形2枚→3×4長方形の例）。環状塗り分け・LCM立方体は専用コンポーネントで別途描画する。",
  variants: { rectTiling: 5213 },
});
