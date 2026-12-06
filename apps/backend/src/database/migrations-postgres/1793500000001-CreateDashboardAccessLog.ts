import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateDashboardAccessLog1793500000001 implements MigrationInterface {
  name = 'CreateDashboardAccessLog1793500000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "dashboard_access_log" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" character varying(36), "action" character varying(20) NOT NULL, "outcome" character varying(10) NOT NULL, "parameters" text NOT NULL, "errorCode" character varying(50), "correlationId" character varying(64), "occurredAt" TIMESTAMP NOT NULL, CONSTRAINT "PK_dashboard_access_log" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_dashboard_access_log_occurred_at" ON "dashboard_access_log" ("occurredAt")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_dashboard_access_log_user_id" ON "dashboard_access_log" ("userId")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_dashboard_access_log_user_id"`);
    await queryRunner.query(
      `DROP INDEX "IDX_dashboard_access_log_occurred_at"`,
    );
    await queryRunner.query(`DROP TABLE "dashboard_access_log"`);
  }
}
