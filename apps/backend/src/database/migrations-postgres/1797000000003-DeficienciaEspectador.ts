import { MigrationInterface, QueryRunner } from 'typeorm';

export class DeficienciaEspectador1797000000003 implements MigrationInterface {
  name = 'DeficienciaEspectador1797000000003';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "espectador" ADD COLUMN "possui_deficiencia" boolean',
    );
    await queryRunner.query(
      'UPDATE "espectador" SET "possui_deficiencia" = true WHERE "id_tipo_deficiencia" IS NOT NULL',
    );
    await queryRunner.query(
      'ALTER TABLE "espectador" ADD CONSTRAINT "fk_espectador_tipo_deficiencia" FOREIGN KEY ("id_tipo_deficiencia") REFERENCES "tipo_deficiencia" ("id_deficiencia") NOT VALID',
    );
    await queryRunner.query(
      'ALTER TABLE "espectador" ADD CONSTRAINT "ck_espectador_deficiencia" CHECK ("possui_deficiencia" IS DISTINCT FROM false OR "id_tipo_deficiencia" IS NULL)',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "espectador" DROP CONSTRAINT "ck_espectador_deficiencia"',
    );
    await queryRunner.query(
      'ALTER TABLE "espectador" DROP CONSTRAINT "fk_espectador_tipo_deficiencia"',
    );
    await queryRunner.query(
      'ALTER TABLE "espectador" DROP COLUMN "possui_deficiencia"',
    );
  }
}
