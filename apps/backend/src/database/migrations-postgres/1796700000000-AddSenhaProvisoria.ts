import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSenhaProvisoria1796700000000 implements MigrationInterface {
  name = 'AddSenhaProvisoria1796700000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "Usuario" ADD COLUMN IF NOT EXISTS "isSenhaProvisoria" boolean NOT NULL DEFAULT false`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "Usuario" DROP COLUMN "isSenhaProvisoria"`,
    );
  }
}
