UPDATE questions SET is_mock_only = 1 WHERE id IN (
  SELECT id FROM questions WHERE category = 'cab_ability' AND sub_category = '暗算' AND is_mock_only = 0 ORDER BY RANDOM() LIMIT 150
);
UPDATE questions SET is_mock_only = 1 WHERE id IN (
  SELECT id FROM questions WHERE category = 'cab_ability' AND sub_category = '法則性' AND is_mock_only = 0 ORDER BY RANDOM() LIMIT 90
);
UPDATE questions SET is_mock_only = 1 WHERE id IN (
  SELECT id FROM questions WHERE category = 'cab_ability' AND sub_category = '命令表' AND is_mock_only = 0 ORDER BY RANDOM() LIMIT 108
);
