import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAssentos1793400000000 implements MigrationInterface {
  name = 'CreateAssentos1793400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "assentos" (
        "id" varchar PRIMARY KEY NOT NULL,
        "version" integer NOT NULL,
        "createdAt" datetime NOT NULL DEFAULT (datetime('now')),
        "updatedAt" datetime NOT NULL DEFAULT (datetime('now')),
        "deletedAt" datetime,
        "ultimoUsuarioId" varchar(36),
        "fila" varchar(3) NOT NULL,
        "numero" integer NOT NULL,
        "tipo" varchar(20) NOT NULL,
        "preferencial" boolean NOT NULL DEFAULT (0)
      )`,
    );

    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_assentos_fila_numero" ON "assentos" ("fila", "numero")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_assentos_fila_numero"`);
    await queryRunner.query(`DROP TABLE "assentos"`);
  }
}
