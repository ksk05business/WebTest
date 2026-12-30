UPDATE company_borders SET test_type = 'TG-WEB', border_level = 'B', description = 'TG-WEBを使用。年度によりSPI3等の場合あり。' WHERE id = 350 AND company_name = '本田技研工業';
UPDATE company_borders SET test_type = 'TG-WEB', border_level = 'B', description = 'TG-WEBを使用。年度により玉手箱等の場合あり。' WHERE id = 351 AND company_name = '日産自動車';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'A', description = 'SPI3を使用。ボーダーは高めの傾向。' WHERE id = 591 AND company_name = '豊田自動織機';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'A', description = 'SPI3を使用。ボーダーは高めの傾向。' WHERE id = 617 AND company_name = 'デンソー';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'B', description = 'SPI3を使用した適性検査を実施。' WHERE id = 620 AND company_name = '日野自動車';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'B', description = 'SPI3を使用した適性検査を実施。' WHERE id = 660 AND company_name = 'ダイハツ工業';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'B', description = 'SPI3を使用した適性検査を実施。' WHERE id = 665 AND company_name = 'いすゞ自動車';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'B', description = 'SPI3を使用した適性検査を実施。' WHERE id = 675 AND company_name = 'ヤマハ発動機';
UPDATE company_borders SET test_type = '玉手箱', border_level = 'B', description = '玉手箱を使用した適性検査を実施。' WHERE id = 694 AND company_name = 'マツダ';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'B', description = 'SPI3を使用した適性検査を実施。' WHERE id = 720 AND company_name = 'アイシン';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'B', description = 'SPI3を使用した適性検査を実施。' WHERE id = 726 AND company_name = '三菱自動車工業';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'B', description = 'SPI3を使用した適性検査を実施。' WHERE id = 734 AND company_name = 'ジェイテクト';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'B', description = 'SPI3を使用した適性検査を実施。' WHERE id = 757 AND company_name = 'SUBARU';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'B', description = 'SPI3を使用した適性検査を実施。' WHERE id = 763 AND company_name = 'スズキ';
INSERT INTO company_borders (company_name, company_name_kana, industry, test_type, border_level, selection_timing, description, has_english, has_structural) VALUES
('トヨタ紡織', 'とよたぼうしょく', '自動車', 'SPI3', 'B', '', 'SPI3を使用した適性検査を実施。', 0, 0),
('日立Astemo', 'ひたちあすても', '自動車', '玉手箱', 'B', '', '日立グループ共通の玉手箱を使用。', 0, 0);
