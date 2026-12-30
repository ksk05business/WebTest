import fs from "node:fs";

const cuts = JSON.parse(fs.readFileSync("scripts/blog-cube-cut-svgs.json", "utf-8"));

function esc(s) {
  return s.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${");
}

let out = "";
out += "// 立方体の切断面（3点を通る平面）記事用の図解。実際にDBへ投入した「立方体の切断面」問題\n";
out += "// （scripts/insert-tgweb-setsudanmen-kumiawase.sql投入時と同じソースHTML）のSVGをそのまま流用。\n";
out += "// 静的な自社作成SVG文字列（ユーザー入力ではない）をdangerouslySetInnerHTMLで描画する。\n";
out += "const DIAGRAMS: Record<string, { main: string; reveal: string }> = {\n";
for (const [key, v] of Object.entries(cuts)) {
  out += `  ${key}: {\n`;
  out += "    main: `" + esc(v.mainSvg) + "`,\n";
  out += "    reveal: `" + esc(v.revealSvg) + "`,\n";
  out += "  },\n";
}
out += "};\n\n";
out += "export function CubeCrossSectionDiagram({\n";
out += "  variant,\n";
out += "  reveal,\n";
out += "}: {\n";
out += '  variant: "triangle" | "quad" | "pentagon" | "hexagon";\n';
out += '  reveal?: "true" | "false";\n';
out += "}) {\n";
out += "  const d = DIAGRAMS[variant];\n";
out += '  const svg = reveal === "true" ? d.reveal : d.main;\n';
out += "  return (\n";
out += "    <div\n";
out += '      className="mx-auto my-4 w-full max-w-[260px] [&>svg]:h-auto [&>svg]:w-full"\n';
out += "      dangerouslySetInnerHTML={{ __html: svg }}\n";
out += "    />\n";
out += "  );\n";
out += "}\n";

fs.writeFileSync("src/components/CubeCrossSectionDiagram.tsx", out);
console.log("written, bytes:", out.length);
