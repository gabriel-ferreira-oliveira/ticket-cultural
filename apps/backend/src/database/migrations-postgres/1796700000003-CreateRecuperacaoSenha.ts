import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateRecuperacaoSenha1796700000003 implements MigrationInterface {
  name = 'CreateRecuperacaoSenha1796700000003';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "recuperacao_senha" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "usuarioId" integer NOT NULL, "codigoHash" character varying(255) NOT NULL, "expiraEm" TIMESTAMP WITH TIME ZONE NOT NULL, "tentativas" integer NOT NULL DEFAULT 0, "usadoEm" TIMESTAMP WITH TIME ZONE, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_recuperacao_senha" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_recuperacao_senha_usuario" ON "recuperacao_senha" ("usuarioId")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_recuperacao_senha_usuario"`);
    await queryRunner.query(`DROP TABLE "recuperacao_senha"`);
  }
}
