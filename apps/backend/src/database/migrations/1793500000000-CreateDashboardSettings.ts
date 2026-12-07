import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateDashboardSettings1793500000000 implements MigrationInterface {
  name = 'CreateDashboardSettings1793500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "dashboard_settings" (
        "id" varchar PRIMARY KEY NOT NULL,
        "version" integer NOT NULL,
        "createdAt" datetime NOT NULL DEFAULT (datetime('now')),
        "updatedAt" datetime NOT NULL DEFAULT (datetime('now')),
        "deletedAt" datetime,
        "ultimoUsuarioId" varchar(36),
        "defaultPeriodPreset" varchar(20) NOT NULL DEFAULT 'SIX_MONTHS',
        "windowValue" integer NOT NULL DEFAULT 12,
        "windowUnit" varchar(10) NOT NULL DEFAULT 'MONTH'
      )`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "dashboard_settings"`);
  }
}
