import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateEventos1793400000000 implements MigrationInterface {
  name = 'CreateEventos1793400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "eventos" (
        "id" varchar PRIMARY KEY NOT NULL,
        "version" integer NOT NULL,
        "createdAt" timestamp NOT NULL DEFAULT now(),
        "updatedAt" timestamp NOT NULL DEFAULT now(),
        "deletedAt" timestamp,
        "ultimoUsuarioId" varchar(36),
        "titulo" varchar NOT NULL,
        "descricao" varchar NOT NULL,
        "antecedencia_emissao_hora" integer NOT NULL,
        "tempo_tolerancia" integer NOT NULL,
        "status" varchar NOT NULL,
        "data_horario_inicio" timestamp NOT NULL,
        "data_horario_fim" timestamp NOT NULL
      )`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "eventos"`);
  }
}
