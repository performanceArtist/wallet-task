SELECT setval(
  pg_get_serial_sequence('transactions', 'id'),
  COALESCE((SELECT MAX(id) FROM transactions), 0) + 1,
  false
);

SELECT setval(
  pg_get_serial_sequence('users', 'id'),
  COALESCE((SELECT MAX(id) FROM users), 0) + 1,
  false
);

SELECT setval(
  pg_get_serial_sequence('accounts', 'id'),
  COALESCE((SELECT MAX(id) FROM accounts), 0) + 1,
  false
);