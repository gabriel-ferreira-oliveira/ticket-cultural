import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateOrganizadoresAndLinkEventos1796900000000
  implements MigrationInterface
{
  name = 'CreateOrganizadoresAndLinkEventos1796900000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "organizadores" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "version" integer NOT NULL DEFAULT 1,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        "deletedAt" TIMESTAMP,
        "ultimoUsuarioId" character varying(36),
        "nome" character varying(50) NOT NULL,
        "sigla" character varying(10) NOT NULL,
        "contato" character varying(30) NOT NULL,
        "email" character varying(255) NOT NULL,
        "ativo" boolean NOT NULL DEFAULT true,
        CONSTRAINT "PK_organizadores" PRIMARY KEY ("id")
      )`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_organizadores_nome_ativo" ON "organizadores" (LOWER("nome")) WHERE "deletedAt" IS NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_organizadores_sigla_ativo" ON "organizadores" (LOWER("sigla")) WHERE "deletedAt" IS NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_organizadores_email_ativo" ON "organizadores" (LOWER("email")) WHERE "deletedAt" IS NULL`,
    );
    await queryRunner.query(
      `INSERT INTO "organizadores"
        ("nome", "sigla", "contato", "email", "ativo", "deletedAt")
       SELECT 'Secretaria de Estado da Cultura', 'SECULT',
              '(62) 0000-0000', 'contato@secult.go.gov.br', true, NULL
       WHERE NOT EXISTS (
         SELECT 1 FROM "organizadores" WHERE LOWER("sigla") = 'secult'
       )`,
    );
    await queryRunner.query(
      `ALTER TABLE "eventos"
       ADD COLUMN "id_organizador" uuid`,
    );
    await queryRunner.query(
      `UPDATE "eventos"
       SET "id_organizador" = (
         SELECT "id" FROM "organizadores"
         WHERE LOWER("sigla") = 'secult'
         ORDER BY "createdAt" ASC
         LIMIT 1
       )
       WHERE "id_organizador" IS NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "eventos"
       ALTER COLUMN "id_organizador" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "eventos"
       ADD CONSTRAINT "FK_eventos_organizadores"
       FOREIGN KEY ("id_organizador")
       REFERENCES "organizadores"("id")
       ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "eventos" DROP CONSTRAINT IF EXISTS "FK_eventos_organizadores"`,
    );
    await queryRunner.query(
      `ALTER TABLE "eventos" DROP COLUMN IF EXISTS "id_organizador"`,
    );
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_organizadores_email_ativo"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_organizadores_sigla_ativo"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_organizadores_nome_ativo"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "organizadores"`);
  }
}
