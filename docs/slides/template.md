---
marp: true
theme: default
paginate: true
header: 'ドキュメントタイトル'
footer: '© 2026 Company Name / Confidential'
style: |
  /* ==== カラーパレット / 基本タイポグラフィ ==== */
  section {
    font-family: 'Hiragino Sans', 'Yu Gothic', 'Segoe UI', 'Noto Sans JP', sans-serif;
    background: #ffffff;
    color: #1a202c;
    padding: 52px 68px;
    font-size: 26px;
  }
  h1 {
    color: #1e3a8a;
    font-size: 1.9em;
    border-bottom: 4px solid #2563eb;
    padding-bottom: 0.2em;
    margin-top: 0;
  }
  h2 {
    color: #2563eb;
    font-size: 1.3em;
  }
  h3 {
    color: #1e40af;
    font-size: 1.05em;
  }
  a { color: #2563eb; }
  strong { color: #1d4ed8; }
  header, footer {
    color: #94a3b8;
    font-size: 0.55em;
  }

  /* ==== タイトルスライド用（class: title） ==== */
  section.title {
    background: linear-gradient(135deg, #1e3a8a 0%, #2563eb 60%, #3b82f6 100%);
    color: #ffffff;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
  section.title h1 {
    color: #ffffff;
    border-bottom: none;
    font-size: 2.5em;
    margin-bottom: 0.1em;
  }
  section.title h2 {
    color: #dbeafe;
    font-weight: 400;
    font-size: 1.2em;
  }
  section.title p { color: #bfdbfe; }

  /* ==== 2列レイアウト ==== */
  .columns {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1.4em;
    align-items: start;
  }

  /* ==== カードデザイン ==== */
  .card {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-left: 5px solid #2563eb;
    border-radius: 10px;
    padding: 0.9em 1.2em;
    box-shadow: 0 2px 8px rgba(15, 23, 42, 0.06);
  }
  .card h3 { margin-top: 0; }
  .card:last-child { margin-bottom: 0; }

  /* ==== 強調ボックス（結論・CTA用） ==== */
  .highlight {
    background: linear-gradient(135deg, #2563eb, #1e3a8a);
    color: #ffffff;
    border-radius: 14px;
    padding: 1.1em 1.5em;
    font-weight: 700;
    box-shadow: 0 6px 16px rgba(30, 58, 138, 0.25);
  }
  .highlight strong { color: #fde68a; }
  .highlight p { margin: 0.3em 0; }

  /* ==== 表 ==== */
  table {
    border-collapse: collapse;
    width: 100%;
    font-size: 0.8em;
  }
  th {
    background: #2563eb;
    color: #ffffff;
    padding: 0.5em 0.9em;
    text-align: left;
  }
  td {
    padding: 0.5em 0.9em;
    border-bottom: 1px solid #e2e8f0;
  }
  tr:nth-child(even) td { background: #f8fafc; }

  /* ==== 箇条書きのアクセント ==== */
  ul > li::marker { color: #2563eb; }
---

<!-- _class: title -->

# ドキュメントタイトル

## サブタイトル・キャッチコピー

発表者名 / 会社名
2026年〇月〇日

---

## 見出し（箇条書きスライド）

- ポイント1：ここに要点を簡潔に記述する
- ポイント2：数字や固有名詞を入れると説得力が増す
- ポイント3：3〜5項目程度に絞ると読みやすい

---

## 見出し（2列レイアウト + カード）

<div class="columns">

<div class="card">

### 左カラム見出し

- 項目A
- 項目B
- 項目C

</div>

<div class="card">

### 右カラム見出し

- 項目D
- 項目E
- 項目F

</div>

</div>

---

## 見出し（表）

| 項目 | 内容 | 備考 |
|---|---|---|
| 項目1 | 内容1 | 備考1 |
| 項目2 | 内容2 | 備考2 |
| 項目3 | 内容3 | 備考3 |

---

## まとめ

<div class="highlight">

**結論・訴求ポイントをここに記述**

具体的なアクション（お問い合わせ・次のステップ）を促す一文。

</div>

お問い合わせ先：contact@example.com
