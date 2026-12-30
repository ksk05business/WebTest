from PIL import Image, ImageFilter, ImageEnhance

CANVAS_W, CANVAS_H = 2560, 1440
SAFE_W, SAFE_H = 1546, 423

src = Image.open("public/ogp.png").convert("RGBA")

# 背景: ogp.pngをキャンバス全体を覆うサイズまで拡大 → 中央クロップ → 強めのブラー →
# ダークブルー〜パープル寄りのオーバーレイで沈める（中央の縮小画像との境界を目立たなくする）。
bg_scale = max(CANVAS_W / src.width, CANVAS_H / src.height)
bg_resized = src.resize(
    (round(src.width * bg_scale), round(src.height * bg_scale)), Image.LANCZOS
)
left = (bg_resized.width - CANVAS_W) // 2
top = (bg_resized.height - CANVAS_H) // 2
bg = bg_resized.crop((left, top, left + CANVAS_W, top + CANVAS_H)).convert("RGB")
bg = bg.filter(ImageFilter.GaussianBlur(radius=60))
bg = ImageEnhance.Brightness(bg).enhance(0.55)

overlay = Image.new("RGB", bg.size, (30, 27, 75))  # indigo-950寄りのダークパープル
bg = Image.blend(bg, overlay, alpha=0.45)

canvas = bg.convert("RGBA")

# 前景: セーフエリア(1546x423)に収まるようアスペクト比を維持して縮小し、中央に配置。
fit_scale = min(SAFE_W / src.width, SAFE_H / src.height)
fg = src.resize(
    (round(src.width * fit_scale), round(src.height * fit_scale)), Image.LANCZOS
)

paste_x = (CANVAS_W - fg.width) // 2
paste_y = (CANVAS_H - fg.height) // 2
canvas.paste(fg, (paste_x, paste_y), fg)

canvas.convert("RGB").save("youtube_banner.png")
print(f"saved youtube_banner.png ({canvas.width}x{canvas.height}), fg size={fg.size}, pasted at ({paste_x},{paste_y})")
