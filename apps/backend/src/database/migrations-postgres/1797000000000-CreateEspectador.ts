import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateEspectador1797000000000 implements MigrationInterface {
  name = 'CreateEspectador1797000000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "espectador" (
        "id_espectador" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "id_pessoa" integer UNIQUE NOT NULL,
        "id_tipo_deficiencia" integer,
        "email" varchar(255) UNIQUE NOT NULL,
        "version" integer NOT NULL DEFAULT 1,
        "createdAt" timestamp NOT NULL DEFAULT now(),
        "updatedAt" timestamp NOT NULL DEFAULT now(),
        "deletedAt" timestamp,
        "ultimoUsuarioId" integer,
        CONSTRAINT "fk_espectador_pessoa" FOREIGN KEY ("id_pessoa")
          REFERENCES "Pessoa" ("id_pessoa")
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE "espectador"');
  }
}
