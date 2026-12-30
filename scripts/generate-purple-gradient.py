from PIL import Image

W, H = 2560, 1440
SMALL = 256  # 低解像度で計算してから拡大（純Pillowのみ、numpy不要）

# 左上(ブルー寄り)→右下(パープル)の対角グラデーション。既存LPのヒーロー配色
# (from-blue-600 via-indigo-600 to-purple-700)に寄せた3色構成。
COLOR_START = (37, 99, 235)   # blue-600
COLOR_MID = (79, 70, 229)     # indigo-600
COLOR_END = (126, 34, 206)    # purple-700


def lerp(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


small_h = round(SMALL * H / W)
img = Image.new("RGB", (SMALL, small_h))
pixels = img.load()
for y in range(small_h):
    for x in range(SMALL):
        t = (x / (SMALL - 1) + y / (small_h - 1)) / 2  # 0(左上)〜1(右下)
        if t < 0.5:
            pixels[x, y] = lerp(COLOR_START, COLOR_MID, t / 0.5)
        else:
            pixels[x, y] = lerp(COLOR_MID, COLOR_END, (t - 0.5) / 0.5)

img = img.resize((W, H), Image.BICUBIC)
img.save(r"C:\Users\Keisuke Fukui\Downloads\purple_gradient_background.png")
print("saved purple_gradient_background.png", (W, H))
