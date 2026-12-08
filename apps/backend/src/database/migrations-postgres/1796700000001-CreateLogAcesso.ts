import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateLogAcesso1796700000001 implements MigrationInterface {
  name = 'CreateLogAcesso1796700000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "log_acesso" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "usuarioId" integer, "email" character varying(254) NOT NULL, "evento" character varying(40) NOT NULL, "origem" character varying(45), "userAgent" character varying(255), "detalhe" character varying(255), "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_log_acesso" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_log_acesso_usuario" ON "log_acesso" ("usuarioId")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_log_acesso_email" ON "log_acesso" ("email")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_log_acesso_created_at" ON "log_acesso" ("createdAt")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_log_acesso_created_at"`);
    await queryRunner.query(`DROP INDEX "IDX_log_acesso_email"`);
    await queryRunner.query(`DROP INDEX "IDX_log_acesso_usuario"`);
    await queryRunner.query(`DROP TABLE "log_acesso"`);
  }
}
