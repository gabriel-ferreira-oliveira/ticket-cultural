import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateEventos1793400000000 implements MigrationInterface {
  name = 'CreateEventos1793400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "eventos" (
        "id" integer PRIMARY KEY NOT NULL,
        "version" integer NOT NULL,
        "createdAt" datetime NOT NULL DEFAULT (datetime('now')),
        "updatedAt" datetime NOT NULL DEFAULT (datetime('now')),
        "deletedAt" datetime,
        "ultimoUsuarioId" varchar(36),
        "titulo" varchar NOT NULL,
        "descricao" varchar NOT NULL,
        "antecedencia_emissao_hora" integer NOT NULL,
        "tempo_tolerancia" integer NOT NULL,
        "status" varchar NOT NULL,
        "data_horario_inicio" datetime NOT NULL,
        "data_horario_fim" datetime NOT NULL
      )`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "eventos"`);
  }
}
