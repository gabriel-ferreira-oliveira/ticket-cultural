import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateBloqueiosAssento1793400000002 implements MigrationInterface {
  name = 'CreateBloqueiosAssento1793400000002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "bloqueios_assento" (
        "id" varchar PRIMARY KEY NOT NULL,
        "version" integer NOT NULL,
        "createdAt" datetime NOT NULL DEFAULT (datetime('now')),
        "updatedAt" datetime NOT NULL DEFAULT (datetime('now')),
        "deletedAt" datetime,
        "ultimoUsuarioId" varchar(36),
        "assentoId" varchar(36) NOT NULL,
        "eventoId" varchar(36),
        "motivo" varchar(20) NOT NULL,
        "abrangencia" varchar(20) NOT NULL,
        "observacao" varchar(200),
        "usuarioId" varchar(36) NOT NULL,
        "bloqueadoEm" datetime NOT NULL,
        "desbloqueadoEm" datetime,
        "usuarioDesbloqueioId" varchar(36),
        CONSTRAINT "FK_bloqueios_assento_assento" FOREIGN KEY ("assentoId") REFERENCES "assentos" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
      )`,
    );

    await queryRunner.query(
      `CREATE INDEX "IDX_bloqueios_assento_ativo" ON "bloqueios_assento" ("assentoId") WHERE "desbloqueadoEm" IS NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_bloqueios_assento_ativo"`);
    await queryRunner.query(`DROP TABLE "bloqueios_assento"`);
  }
}
