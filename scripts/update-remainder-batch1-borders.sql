-- 総合商社
UPDATE company_borders SET test_type = '玉手箱', border_level = 'S', description = '玉手箱を使用。5大商社の一角として計数・言語ともに高得点が求められ、ボーダーは高い。' WHERE id = 331 AND company_name = '伊藤忠商事';
UPDATE company_borders SET test_type = '玉手箱', border_level = 'S', description = '玉手箱を使用。5大商社の一角として計数・言語ともに高得点が求められ、ボーダーは高い。' WHERE id = 332 AND company_name = '三井物産';
UPDATE company_borders SET test_type = 'Web-CAB', border_level = 'S', description = 'CAB（テストセンター）と小論文を使用。5大商社の一角として選考基準は厳しく、ボーダーは高い。' WHERE id = 333 AND company_name = '住友商事';
UPDATE company_borders SET test_type = 'GAB / C-GAB', border_level = 'S', description = 'GAB（テストセンター）を使用。5大商社の一角として計数・言語ともに高得点が求められ、ボーダーは高い。' WHERE id = 334 AND company_name = '丸紅';
UPDATE company_borders SET test_type = 'GAB / C-GAB', border_level = 'A', description = 'GAB（テストセンター）を使用。準大手商社として競争率は高いが、5大商社よりはやや通過しやすいとされる。' WHERE id = 473 AND company_name = '双日';
-- 専門商社
UPDATE company_borders SET test_type = 'GAB / C-GAB', border_level = 'A', description = 'GAB（テストセンター）を使用。鉄鋼専門商社として人気が高く、ボーダーは高めとされる。' WHERE id = 402 AND company_name = '伊藤忠丸紅鉄鋼';
UPDATE company_borders SET test_type = 'GAB / C-GAB', border_level = 'A', description = 'GAB（テストセンター）を使用。自動車関連専門商社として人気が高く、ボーダーは高めとされる。' WHERE id = 495 AND company_name = '豊田通商';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'B', description = 'SPI（言語・非言語、選考ルートにより玉手箱の報告もあり）を使用。業界一般の目安として正答率6〜7割程度とされる（企業別の詳細な数値は非公表）。' WHERE id = 515 AND company_name = '長瀬産業';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'B', description = '公表情報は限られるが、専門商社業界で一般的なSPI3が用いられる傾向にある。業界一般の目安として正答率6〜7割程度とされる（企業別の詳細な数値は非公表）。' WHERE id = 639 AND company_name = '岩谷産業';
-- 外資メーカー
UPDATE company_borders SET test_type = '独自形式', border_level = 'S', description = '独自のゲーム形式選考を実施。外資系消費財メーカーとして人気・競争率が非常に高い。' WHERE id = 399 AND company_name = 'ユニリーバ・ジャパン';
UPDATE company_borders SET test_type = '独自形式', border_level = 'A', description = '独自形式（言語・非言語・英語・性格）を使用。外資系化粧品メーカーとして人気が高く、ボーダーは高めとされる。' WHERE id = 422 AND company_name = '日本ロレアル';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'A', description = 'SPI（Webテスティング、選考ルートにより玉手箱の報告もあり）を使用。世界的製薬企業として人気が高く、ボーダーは高めとされる。' WHERE id = 554 AND company_name = 'MSD';
UPDATE company_borders SET test_type = '玉手箱', border_level = 'A', description = '玉手箱を使用。外資系製薬大手として人気が高く、ボーダーは高めとされる。' WHERE id = 610 AND company_name = 'ファイザー';
-- 広告代理店
UPDATE company_borders SET test_type = '玉手箱', border_level = 'A', description = '玉手箱（Webテスティング）・C-GABを使用（専門職試験あり）。電通と並ぶ大手広告代理店として人気が高く、ボーダーは高めとされる。' WHERE id = 371 AND company_name = '博報堂';
UPDATE company_borders SET test_type = '玉手箱', border_level = 'A', description = '玉手箱（Webテスティング）・C-GABを使用（専門職試験あり）。博報堂グループの中核会社として人気が高く、ボーダーは高めとされる。' WHERE id = 460 AND company_name = '博報堂DYメディアパートナーズ';
UPDATE company_borders SET test_type = '独自形式', border_level = 'B', description = '自社オリジナルのWebテスト（言語・非言語・英語・性格）のほか玉手箱・CABが課される場合もある。業界一般の目安として正答率6〜7割程度とされる（企業別の詳細な数値は非公表）。' WHERE id = 481 AND company_name = 'ジェイアール東日本企画';
UPDATE company_borders SET test_type = 'TG-WEB', border_level = 'B', description = 'TG-WEBと独自の他己評価型適性検査「GROW」を使用。業界一般の目安として正答率6〜7割程度とされる（企業別の詳細な数値は非公表）。' WHERE id = 551 AND company_name = '東急エージェンシー';
UPDATE company_borders SET test_type = '玉手箱', border_level = 'B', description = '玉手箱（テストセンター、選考ルートによりSPIの報告もあり）を使用。業界一般の目安として正答率6〜7割程度とされる（企業別の詳細な数値は非公表）。' WHERE id = 586 AND company_name = 'ADKホールディングス';
-- 不動産（デベロッパー）
UPDATE company_borders SET test_type = 'TG-WEB', border_level = 'A', description = 'TG-WEBを使用。大手デベロッパーとして人気が高く、ボーダーは高めとされる。' WHERE id = 368 AND company_name = '三菱地所';
UPDATE company_borders SET test_type = '玉手箱', border_level = 'A', description = '玉手箱（英語を含む）を使用。大手デベロッパーとして人気が高く、ボーダーは高めとされる。' WHERE id = 369 AND company_name = '住友不動産';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'B', description = 'SPI3（テストセンター）を使用。業界一般の目安として正答率6〜7割程度とされる（企業別の詳細な数値は非公表）。' WHERE id = 378 AND company_name = 'ヒューリック';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'B', description = 'SPI3（テストセンター）を使用。業界一般の目安として正答率6〜7割程度とされる（企業別の詳細な数値は非公表）。' WHERE id = 398 AND company_name = '東急不動産';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'B', description = '公表情報は限られるが、同業界で一般的なSPI3が用いられる傾向にある。業界一般の目安として正答率6〜7割程度とされる（企業別の詳細な数値は非公表）。' WHERE id = 415 AND company_name = '東京建物';
UPDATE company_borders SET test_type = '玉手箱', border_level = 'A', description = '玉手箱（言語32問15分・計数29問15分程度の短時間区切り形式）を使用。六本木ヒルズ等の開発で知られ人気が高く、ボーダーは高めとされる。' WHERE id = 416 AND company_name = '森ビル';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'B', description = '公表情報は限られるが、同業界で一般的なSPI3が用いられる傾向にある。業界一般の目安として正答率6〜7割程度とされる（企業別の詳細な数値は非公表）。' WHERE id = 417 AND company_name = '森トラスト';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'B', description = '公表情報は限られるが、同業界で一般的なSPI3が用いられる傾向にある。業界一般の目安として正答率6〜7割程度とされる（企業別の詳細な数値は非公表）。' WHERE id = 418 AND company_name = 'ケネディクス';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'A', description = 'SPI3を使用。大手デベロッパーとして人気が高く、ボーダーは高めとされる。' WHERE id = 475 AND company_name = '野村不動産';
-- エネルギー
UPDATE company_borders SET test_type = 'GAB / C-GAB', border_level = 'A', description = 'C-GAB（テストセンター）を使用。大手都市ガス会社として人気が高く、ボーダーは高めとされる。' WHERE id = 420 AND company_name = '東京ガス';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'A', description = 'SPI（テストセンター、英語含む）を使用。国内最大の資源開発企業として人気・待遇面で競争率が高い。' WHERE id = 459 AND company_name = 'INPEX';
UPDATE company_borders SET test_type = '独自形式', border_level = 'A', description = '独自の適性検査「GROW」を使用。大手石油元売りとして人気が高く、ボーダーは高めとされる。' WHERE id = 508 AND company_name = '出光興産';
UPDATE company_borders SET test_type = '独自形式', border_level = 'A', description = '独自の適性検査「GPS」を使用。大手電力会社として人気が高く、ボーダーは高めとされる。' WHERE id = 623 AND company_name = '関西電力';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'B', description = '公表情報は限られるが、電力業界で一般的なSPI3が用いられる傾向にある。業界一般の目安として正答率6〜7割程度とされる（企業別の詳細な数値は非公表）。' WHERE id = 713 AND company_name = '東北電力';
-- インターネット
UPDATE company_borders SET test_type = 'SPI3', border_level = 'A', description = 'SPI（自宅受検、言語・非言語）を使用。ボーダーは正答率7〜8割程度とされ、非言語は速度も求められる。' WHERE id = 358 AND company_name = 'LINEヤフー';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'A', description = 'SPIと独自の性格検査を使用。人気IT企業として競争率が高く、ボーダーは高めとされる。' WHERE id = 359 AND company_name = 'サイバーエージェント';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'A', description = 'SPI（WEBプログラミングテストと合わせて実施）を使用。医療系IT大手として人気が高く、ボーダーは高めとされる。' WHERE id = 456 AND company_name = 'エムスリー';
UPDATE company_borders SET test_type = '玉手箱', border_level = 'A', description = '玉手箱（言語25分・非言語35分程度）を使用。大手ゲーム・IT企業として人気が高く、ボーダーは高めとされる。' WHERE id = 557 AND company_name = 'ディー・エヌ・エー';
-- 製薬
UPDATE company_borders SET test_type = '玉手箱', border_level = 'A', description = 'Web-GAB・玉手箱を使用（テストセンターSPIの報告もあり）。国内製薬最大手として人気が高く、ボーダーは高めとされる。' WHERE id = 354 AND company_name = '武田薬品工業';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'A', description = 'SPI3（テストセンター・WEBテスティング）と専門分野の筆記試験を使用。大手製薬として人気が高く、ボーダーは高めとされる。' WHERE id = 485 AND company_name = '塩野義製薬';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'B', has_english = 1, has_structural = 1, description = 'SPI3（テストセンター、英語・構造的把握力を含む）とWeb作文を使用。業界一般の目安として正答率6〜7割程度とされる（企業別の詳細な数値は非公表）。' WHERE id = 490 AND company_name = '住友ファーマ';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'B', has_english = 1, has_structural = 1, description = 'SPI3（テストセンター・WEBテスティング、英語・構造的把握力を含む）を使用。業界一般の目安として正答率6〜7割程度とされる（企業別の詳細な数値は非公表）。' WHERE id = 499 AND company_name = '大正製薬';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'A', description = 'SPI（WEBテスティング）を使用。国内製薬大手として人気が高く、ボーダーは高めとされる。' WHERE id = 501 AND company_name = 'アステラス製薬';
-- 日系投資運用
UPDATE company_borders SET test_type = 'SPI3', border_level = 'A', description = 'SPI3（テストセンター）を使用。三井住友フィナンシャルグループ系の資産運用会社として人気が高く、ボーダーは高めとされる。' WHERE id = 382 AND company_name = '三井住友DSアセットマネジメント';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'B', description = '公表情報は限られるが、資産運用業界で一般的なSPI3が用いられる傾向にある。独立系ベンチャーキャピタルとして専門性が問われる。' WHERE id = 393 AND company_name = 'JAFCO';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'A', description = 'SPI3（テストセンター）を使用。大和証券グループの資産運用会社として人気が高く、ボーダーは高めとされる。' WHERE id = 395 AND company_name = '大和アセットマネジメント';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'A', description = 'SPI3（テストセンター）を使用。三菱UFJフィナンシャル・グループ系の資産運用会社として人気が高く、ボーダーは高めとされる。' WHERE id = 396 AND company_name = '三菱UFJアセットマネジメント';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'A', description = 'SPI3（テストセンター）を使用。三井住友トラストグループ系の資産運用会社として人気が高く、ボーダーは高めとされる。' WHERE id = 397 AND company_name = '三井住友トラスト・アセットマネジメント';
-- 日系証券・保険
UPDATE company_borders SET test_type = 'SPI3', border_level = 'C', description = '公表情報は限られるが、証券業界で一般的なSPI3が用いられる傾向にある。独立系のオンライン証券会社として比較的通過しやすいとされる。' WHERE id = 470 AND company_name = '松井証券';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'B', description = '公表情報は限られるが、証券業界で一般的なSPI3が用いられる傾向にある。ネット証券大手として近年人気が高まっている。' WHERE id = 512 AND company_name = 'SBI証券';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'C', description = '公表情報は限られるが、生命保険業界で一般的なSPI3が用いられる傾向にある。準大手生保として比較的通過しやすいとされる。' WHERE id = 664 AND company_name = '太陽生命保険';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'C', description = '公表情報は限られるが、生命保険業界で一般的なSPI3が用いられる傾向にある。準大手生保として比較的通過しやすいとされる。' WHERE id = 670 AND company_name = '大樹生命保険';
-- 公的金融
UPDATE company_borders SET test_type = 'TG-WEB', border_level = 'A', description = 'TG-WEBを使用。政府系金融機関として人気が高く、ボーダーは高めとされる。' WHERE id = 386 AND company_name = '国際協力銀行';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'S', description = 'SPIを使用。政策金融機関として難易度・人気ともに非常に高く、ボーダーは高い。' WHERE id = 458 AND company_name = '日本政策投資銀行';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'A', description = 'SPIを使用。系統金融機関として人気が高く、ボーダーは高めとされる。' WHERE id = 471 AND company_name = '農林中央金庫';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'S', description = 'Webテストとエントリーシートによる書類選考を実施。日本の中央銀行として難易度・人気ともに最高水準とされる。' WHERE id = 544 AND company_name = '日本銀行';
UPDATE company_borders SET test_type = 'TG-WEB', border_level = 'B', description = 'TG-WEB・SPI（テストセンター）を使用。政府系金融機関の中では採用人数が多く、標準的なボーダーとされる。' WHERE id = 558 AND company_name = '日本政策金融公庫';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'B', description = '公表情報は限られるが、公的金融機関で一般的なSPI3が用いられる傾向にある。業界一般の目安として正答率6〜7割程度とされる（企業別の詳細な数値は非公表）。' WHERE id = 582 AND company_name = '商工組合中央金庫';
