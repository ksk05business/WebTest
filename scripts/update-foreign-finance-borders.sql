UPDATE company_borders SET test_type = '独自形式', border_level = 'S', description = 'HireVue等の独自ゲームアセスメントを実施。' WHERE id = 341 AND company_name = 'ゴールドマン・サックス証券';
UPDATE company_borders SET test_type = 'TG-WEB', border_level = 'S', description = 'TG-WEBを使用した適性検査を実施。' WHERE id = 342 AND company_name = 'モルガン・スタンレーMUFG証券';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'B', description = 'SPI3を使用した適性検査を実施。' WHERE id = 532 AND company_name = 'アフラック生命保険';
UPDATE company_borders SET test_type = '玉手箱', border_level = 'B', description = '玉手箱を使用した適性検査を実施。' WHERE id = 619 AND company_name = 'AIG損害保険';
INSERT INTO company_borders (company_name, company_name_kana, industry, test_type, border_level, selection_timing, description, has_english, has_structural) VALUES
('JPモルガン', 'じぇーぴーもるがん', '外資系金融', '独自形式', 'S', '', 'Pymetricsなどの独自ゲームアセスメントを実施。', 0, 0),
('BofA証券', 'びーおーえふえーしょうけん', '外資系金融', '玉手箱', 'S', '', '玉手箱を使用した適性検査を実施。', 0, 0),
('UBS証券', 'ゆーびーえすしょうけん', '外資系金融', '独自形式', 'S', '', '独自のCultural Appraisals等を実施。', 0, 0),
('BNPパリバ', 'びーえぬぴーぱりば', '外資系金融', '玉手箱', 'A', '', '玉手箱を使用した適性検査を実施。', 0, 0),
('ブラックロック・ジャパン', 'ぶらっくろっくじゃぱん', '外資系金融', '独自形式', 'S', '', '英語・論理テスト等の独自適性検査を実施。', 0, 0),
('メットライフ生命', 'めっとらいふせいめい', '外資系金融', '玉手箱', 'B', '', '玉手箱を使用した適性検査を実施。', 0, 0),
('プルデンシャル生命保険', 'ぷるでんしゃるせいめいほけん', '外資系金融', 'SPI3', 'B', '', 'SPI3を使用した適性検査を実施。', 0, 0);
