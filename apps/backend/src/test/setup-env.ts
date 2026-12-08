process.env.NODE_ENV = 'test';

process.env.DB_HOST ??= '127.0.0.1';
process.env.DB_PORT ??= '5432';
process.env.DB_USER ??= 'postgres';
process.env.DB_PASSWORD ??= 'postgres';
process.env.DB_NAME_TEST ??= 'ticket_cultural_test';

process.env.JWT_SECRET ??= 'test-secret-key-for-integration-tests';
process.env.JWT_EXPIRES_IN ??= '1h';

process.env.ADMIN_EMAIL ??= 'admin@ueg.br';
process.env.ADMIN_PASSWORD ??= 'AdminPassword123!';
process.env.ADMIN_NOME ??= 'Administrador';
process.env.ADMIN_CPF ??= '529.982.247-25';
process.env.ADMIN_DATA_NASCIMENTO ??= '1970-01-01';
process.env.ADMIN_TELEFONE ??= '62999991234';
process.env.ADMIN_CEP ??= '74000-000';
process.env.ADMIN_ENDERECO ??= 'Rua do Administrador, 1';
process.env.ADMIN_BAIRRO ??= 'Centro';

process.env.EMAIL_DISABLED = 'true';
process.env.FRONTEND_URL ??= 'http://localhost:4200';
