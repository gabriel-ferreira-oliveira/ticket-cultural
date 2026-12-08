import { MigrationInterface, QueryRunner } from 'typeorm';

export class DeficienciaDependenteOpcional1797000000004 implements MigrationInterface {
  name = 'DeficienciaDependenteOpcional1797000000004';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "dependente" ALTER COLUMN "possui_deficiencia" DROP NOT NULL',
    );
    await queryRunner.query(
      'ALTER TABLE "dependente" DROP CONSTRAINT "ck_dependente_deficiencia"',
    );
    await queryRunner.query(
      'ALTER TABLE "dependente" ADD CONSTRAINT "ck_dependente_deficiencia" CHECK ("possui_deficiencia" IS TRUE OR "id_tipo_deficiencia" IS NULL)',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "dependente" ALTER COLUMN "possui_deficiencia" SET NOT NULL',
    );
    await queryRunner.query(
      'ALTER TABLE "dependente" DROP CONSTRAINT "ck_dependente_deficiencia"',
    );
    await queryRunner.query(
      'ALTER TABLE "dependente" ADD CONSTRAINT "ck_dependente_deficiencia" CHECK ("possui_deficiencia" OR "id_tipo_deficiencia" IS NULL)',
    );
  }
}
