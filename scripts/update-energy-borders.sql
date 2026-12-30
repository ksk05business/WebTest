UPDATE company_borders SET test_type = 'SPI3', border_level = 'B', description = 'SPI3を使用（テストセンター）。正答率7割程度が目安とされる。' WHERE id = 365 AND company_name = '東京電力ホールディングス';
UPDATE company_borders SET test_type = '玉手箱', border_level = 'B', description = '玉手箱を使用。正答率6〜7割程度が目安とされ、比較的低めとの声もある。' WHERE id = 482 AND company_name = 'ENEOS';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'B', description = 'SPI3を使用。ボーダーはやや高めとされるが、具体的な数値は非公表。' WHERE id = 511 AND company_name = '大阪ガス';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'A', description = 'SPI3を使用（テストセンター）。正答率7〜8割が目安とされ、8割は確保しておきたいとされる。' WHERE id = 517 AND company_name = 'JERA';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'B', description = 'SPI3を使用（テストセンター）。正答率6〜7割程度が目安とされる。' WHERE id = 527 AND company_name = '中部電力';
UPDATE company_borders SET test_type = 'SPI3', border_level = 'B', description = 'SPI3を使用。業界一般の目安として正答率6〜7割程度とされる（企業別の詳細な数値は非公表）。' WHERE id = 641 AND company_name = '九州電力';
