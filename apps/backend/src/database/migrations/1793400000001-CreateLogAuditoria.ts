import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateLogAuditoria1793400000001 implements MigrationInterface {
  name = 'CreateLogAuditoria1793400000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "log_auditoria" (
        "id" varchar PRIMARY KEY NOT NULL,
        "usuarioId" varchar(36),
        "acao" varchar(50) NOT NULL,
        "recurso" varchar(50) NOT NULL,
        "recursoId" varchar(36) NOT NULL,
        "valoresAnteriores" text,
        "valoresNovos" text,
        "createdAt" datetime NOT NULL DEFAULT (datetime('now')),
        "correlationId" varchar(64)
      )`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "log_auditoria"`);
  }
}
