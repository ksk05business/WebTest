UPDATE company_borders SET test_type = 'SPI3', border_level = 'A', description = 'SPI3を使用した適性検査を実施。' WHERE id = 451 AND company_name = 'M&Aキャピタルパートナーズ';
UPDATE company_borders SET test_type = 'TG-WEB', border_level = 'S', description = 'TG-WEBを使用した適性検査を実施。' WHERE id = 455 AND company_name = 'KPMG FAS';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'B', description = 'SPI3を使用した適性検査を実施。' WHERE id = 452 AND company_name = 'ストライク';
UPDATE company_borders SET test_type = 'TG-WEB', border_level = 'S', description = 'TG-WEBを使用した適性検査を実施。' WHERE id = 412 AND company_name = 'デロイトトーマツファイナンシャルアドバイザリー';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'A', description = 'SPI3を使用した適性検査を実施。' WHERE id = 450 AND company_name = '日本M&Aセンター';
UPDATE company_borders SET test_type = '玉手箱', border_level = 'S', description = '玉手箱を使用した適性検査を実施。' WHERE id = 374 AND company_name = 'PwCアドバイザリー';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'A', description = 'SPI3を使用した適性検査を実施。' WHERE id = 394 AND company_name = 'フロンティアマネジメント';
UPDATE company_borders SET test_type = 'GAB / C-GAB', border_level = 'S', description = '旧GCAの選考形式を踏襲したGAB / C-GABを実施。' WHERE id = 453 AND company_name = 'フーリハン・ロキー';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'B', description = 'SPI3を使用した適性検査を実施。' WHERE id = 454 AND company_name = 'レコフ';
INSERT INTO company_borders (company_name, company_name_kana, industry, test_type, border_level, selection_timing, description, has_english, has_structural)
VALUES ('M&A総合研究所', 'えむあんどえーそうごうけんきゅうじょ', 'M&A', 'SPI3', 'A', '', 'SPI3のテストセンター受検を実施。', 0, 0);
