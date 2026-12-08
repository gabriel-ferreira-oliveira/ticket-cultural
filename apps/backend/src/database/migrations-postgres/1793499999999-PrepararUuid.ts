import { MigrationInterface, QueryRunner } from 'typeorm';

/** Prepara a função usada pelas migrations anteriores ao schema inicial. */
export class PrepararUuid1793499999999 implements MigrationInterface {
  name = 'PrepararUuid1793499999999';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');
  }

  async down(): Promise<void> {
    // A extensão pode ser compartilhada por outras tabelas e aplicações.
  }
}
