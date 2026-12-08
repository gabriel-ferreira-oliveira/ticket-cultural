import { MigrationInterface, QueryRunner } from 'typeorm';

export class FixEventosUuidPrimaryKey1796700000000 implements MigrationInterface {
  name = 'FixEventosUuidPrimaryKey1796700000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const invalidIds = await queryRunner.query(
      `SELECT COUNT(*)::int AS "count"
       FROM "eventos"
       WHERE "id" !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'`,
    );
    const invalidIdCount = Number(invalidIds[0]?.count ?? 0);

    if (invalidIdCount > 0) {
      throw new Error(
        `Não é possível converter eventos.id para UUID: ${invalidIdCount} registro(s) têm IDs inválidos.`,
      );
    }

    const foreignKeys = await queryRunner.query(
      `SELECT "conname"
       FROM "pg_constraint"
       WHERE "contype" = 'f'
         AND "confrelid" = '"eventos"'::regclass`,
    );

    if (foreignKeys.length > 0) {
      throw new Error(
        `Não é possível converter eventos.id para UUID enquanto houver chaves estrangeiras apontando para a coluna: ${foreignKeys
          .map(({ conname }: { conname: string }) => conname)
          .join(', ')}.`,
      );
    }

    await queryRunner.query(
      `ALTER TABLE "eventos"
       ALTER COLUMN "id" TYPE uuid USING "id"::uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "eventos"
       ALTER COLUMN "id" SET DEFAULT uuid_generate_v4()`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "eventos" ALTER COLUMN "id" DROP DEFAULT`,
    );
    await queryRunner.query(
      `ALTER TABLE "eventos"
       ALTER COLUMN "id" TYPE character varying USING "id"::text`,
    );
  }
}
