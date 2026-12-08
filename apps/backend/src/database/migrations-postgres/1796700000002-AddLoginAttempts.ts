import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddLoginAttempts1796700000002 implements MigrationInterface {
  name = 'AddLoginAttempts1796700000002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "Usuario" ADD COLUMN IF NOT EXISTS "tentativas_falhas" integer NOT NULL DEFAULT 0`,
    );
    await queryRunner.query(
      `ALTER TABLE "Usuario" ADD COLUMN IF NOT EXISTS "bloqueado_ate" TIMESTAMP WITH TIME ZONE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "Usuario" DROP COLUMN "bloqueado_ate"`);
    await queryRunner.query(
      `ALTER TABLE "Usuario" DROP COLUMN "tentativas_falhas"`,
    );
  }
}
