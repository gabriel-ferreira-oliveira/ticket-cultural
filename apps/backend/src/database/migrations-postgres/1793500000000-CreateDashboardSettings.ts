import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateDashboardSettings1793500000000 implements MigrationInterface {
  name = 'CreateDashboardSettings1793500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "dashboard_settings" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "version" integer NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP, "ultimoUsuarioId" character varying(36), "defaultPeriodPreset" character varying(20) NOT NULL DEFAULT 'SIX_MONTHS', "windowValue" integer NOT NULL DEFAULT 12, "windowUnit" character varying(10) NOT NULL DEFAULT 'MONTH', CONSTRAINT "PK_dashboard_settings" PRIMARY KEY ("id"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "dashboard_settings"`);
  }
}
