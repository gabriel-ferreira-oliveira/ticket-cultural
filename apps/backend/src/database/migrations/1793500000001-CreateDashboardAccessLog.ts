import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateDashboardAccessLog1793500000001 implements MigrationInterface {
  name = 'CreateDashboardAccessLog1793500000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "dashboard_access_log" (
        "id" varchar PRIMARY KEY NOT NULL,
        "userId" varchar(36),
        "action" varchar(20) NOT NULL,
        "outcome" varchar(10) NOT NULL,
        "parameters" text NOT NULL,
        "errorCode" varchar(50),
        "correlationId" varchar(64),
        "occurredAt" datetime NOT NULL
      )`,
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
