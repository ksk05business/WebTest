---
marp: true
theme: default
paginate: true
header: 'WebTest 企業向け導入提案書'
footer: '© 2026 WebTest / Confidential'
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

# WebTest

## 採用力を高める、適性検査 × 匿名スカウトサービス

企業向け導入のご提案
2026年9月

---

## 貴社が抱える採用課題

- **母集団形成コストの高騰**：求人広告・人材紹介の単価上昇で採用単価が悪化
- **選考初期の見極めが困難**：ES・面接だけでは応募者の地頭力・基礎能力を客観評価しにくい
- **埋もれた優秀人材へのアプローチ不足**：知名度で不利な自社に届く母集団が偏りがち
- **個人情報保護への配慮**：候補者データを扱う以上、同意設計・開示範囲の透明性が必須

---

## WebTestが提供する価値

<div class="columns">

<div class="card">

### 高精度Webテスト模試

SPI3・玉手箱・TG-WEB・GAB/C-GAB・CAB・SCOA等、主要Webテストを幅広くカバー。偏差値・順位をリアルタイム算出し、候補者の地頭力を客観的な指標で把握できます。

</div>

<div class="card">

### 匿名2段階開示スカウト

候補者は大学群・偏差値等の匿名属性のみで公開。企業がオファーを送り、候補者が**承諾**した場合にのみ氏名・連絡先が開示されるため、個人情報保護の観点でも安心です。

</div>

<div class="card">

### 忘却曲線に基づく復習機能

エビングハウスの忘却曲線を応用した反復復習で学習定着率を向上。対策に本気で取り組む、意欲の高い学生層にリーチできます。

</div>

<div class="card">

### 精密な属性フィルタ検索

大学群・文理・志望業界・希望職種・偏差値下限など、貴社の採用要件に合わせて候補者を絞り込み検索できます。

</div>

</div>

---

## ご利用プラン（トークン制）

候補者へのスカウト送信・おすすめ企業枠への掲載は、いずれもトークン消費型でシンプルに運用できます。

| プラン | トークン数 | 価格 | 特典 |
|---|---|---|---|
| ミニパック | 50 | ¥40,000 | ー |
| スタンダードパック | 100 | ¥60,000 | おすすめ表示バッジ付与 |
| ボリュームパック | 300 | ¥150,000 | ー |

- スカウト送信：1件につき1トークン消費
- おすすめ企業表示：1日あたり1トークン消費（7 / 14 / 30日から選択）
- 審査承認時、**初回無料トークン30枚**を進呈

---

## まとめ・導入までの流れ

1. 利用申請フォームより企業情報をご登録
2. 運営による審査（担当者より個別にご連絡）
3. 承認後、無料トークン30枚を自動付与
4. 候補者検索・スカウト送信を即日開始可能

<div class="highlight">

**まずは無料トークン30枚から、WebTestのスカウト効果をお試しください。**

学生側は完全無料・第三者提供は本人同意ベースで運用しているため、安心してご利用いただけます。

</div>

お問い合わせ：`/company/apply` より受付中
