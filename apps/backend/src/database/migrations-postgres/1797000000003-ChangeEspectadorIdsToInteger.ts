import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Alinha o módulo de Espectador ao contrato de ingresso: IDs inteiros.
 * Bancos novos já são criados com inteiros pelas migrations originais,
 * portanto esta migration apenas converte instalações que rodaram a versão
 * UUID anterior.
 */
export class ChangeEspectadorIdsToInteger1797000000003
  implements MigrationInterface
{
  name = 'ChangeEspectadorIdsToInteger1797000000003';

  async up(queryRunner: QueryRunner): Promise<void> {
    if (!(await this.colunaEhUuid(queryRunner, 'espectador', 'id_espectador'))) {
      return;
    }

    await queryRunner.query(
      `ALTER TABLE "dependente" DROP CONSTRAINT IF EXISTS "fk_dependente_espectador"`,
    );
    await queryRunner.query(`DROP INDEX IF EXISTS "idx_dependente_espectador"`);
    await queryRunner.query(`CREATE SEQUENCE IF NOT EXISTS "espectador_id_int_seq"`);
    await queryRunner.query(`CREATE SEQUENCE IF NOT EXISTS "dependente_id_int_seq"`);
    await queryRunner.query(
      `ALTER TABLE "espectador" ADD COLUMN "id_espectador_int" integer`,
    );
    await queryRunner.query(
      `UPDATE "espectador" SET "id_espectador_int" = nextval('espectador_id_int_seq')`,
    );
    await queryRunner.query(
      `ALTER TABLE "espectador" ALTER COLUMN "id_espectador_int" SET DEFAULT nextval('espectador_id_int_seq')`,
    );
    await queryRunner.query(
      `ALTER SEQUENCE "espectador_id_int_seq" OWNED BY "espectador"."id_espectador_int"`,
    );
    await queryRunner.query(
      `ALTER TABLE "dependente" ADD COLUMN "id_dependente_int" integer`,
    );
    await queryRunner.query(
      `UPDATE "dependente" SET "id_dependente_int" = nextval('dependente_id_int_seq')`,
    );
    await queryRunner.query(
      `ALTER TABLE "dependente" ALTER COLUMN "id_dependente_int" SET DEFAULT nextval('dependente_id_int_seq')`,
    );
    await queryRunner.query(
      `ALTER SEQUENCE "dependente_id_int_seq" OWNED BY "dependente"."id_dependente_int"`,
    );
    await queryRunner.query(
      `ALTER TABLE "dependente" ADD COLUMN "id_espectador_int" integer`,
    );
    await queryRunner.query(
      `UPDATE "dependente" d SET "id_espectador_int" = e."id_espectador_int" FROM "espectador" e WHERE d."id_espectador" = e."id_espectador"`,
    );
    await queryRunner.query(
      `ALTER TABLE "dependente" DROP CONSTRAINT IF EXISTS "dependente_pkey"`,
    );
    await queryRunner.query(
      `ALTER TABLE "espectador" DROP CONSTRAINT IF EXISTS "espectador_pkey"`,
    );
    await queryRunner.query(`ALTER TABLE "dependente" DROP COLUMN "id_dependente"`);
    await queryRunner.query(
      `ALTER TABLE "dependente" RENAME COLUMN "id_dependente_int" TO "id_dependente"`,
    );
    await queryRunner.query(
      `ALTER TABLE "dependente" ADD PRIMARY KEY ("id_dependente")`,
    );
    await queryRunner.query(`ALTER TABLE "dependente" DROP COLUMN "id_espectador"`);
    await queryRunner.query(
      `ALTER TABLE "dependente" RENAME COLUMN "id_espectador_int" TO "id_espectador"`,
    );
    await queryRunner.query(`ALTER TABLE "espectador" DROP COLUMN "id_espectador"`);
    await queryRunner.query(
      `ALTER TABLE "espectador" RENAME COLUMN "id_espectador_int" TO "id_espectador"`,
    );
    await queryRunner.query(
      `ALTER TABLE "espectador" ADD PRIMARY KEY ("id_espectador")`,
    );
    await queryRunner.query(`ALTER TABLE "dependente" ALTER COLUMN "id_espectador" SET NOT NULL`);
    await queryRunner.query(
      `CREATE INDEX "idx_dependente_espectador" ON "dependente" ("id_espectador")`,
    );
    await queryRunner.query(
      `ALTER TABLE "dependente" ADD CONSTRAINT "fk_dependente_espectador" FOREIGN KEY ("id_espectador") REFERENCES "espectador" ("id_espectador")`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    if (!(await this.colunaEhUuid(queryRunner, 'espectador', 'id_espectador'))) {
      await queryRunner.query(`DROP INDEX IF EXISTS "idx_dependente_espectador"`);
      await queryRunner.query(
        `ALTER TABLE "dependente" DROP CONSTRAINT IF EXISTS "fk_dependente_espectador"`,
      );
      await queryRunner.query(
        `ALTER TABLE "dependente" ADD COLUMN "id_dependente_uuid" uuid DEFAULT gen_random_uuid()`,
      );
      await queryRunner.query(
        `ALTER TABLE "espectador" ADD COLUMN "id_espectador_uuid" uuid DEFAULT gen_random_uuid()`,
      );
      await queryRunner.query(
        `ALTER TABLE "dependente" ADD COLUMN "id_espectador_uuid" uuid`,
      );
      await queryRunner.query(
        `UPDATE "dependente" d SET "id_espectador_uuid" = e."id_espectador_uuid" FROM "espectador" e WHERE d."id_espectador" = e."id_espectador"`,
      );
      await queryRunner.query(
        `ALTER TABLE "dependente" DROP CONSTRAINT IF EXISTS "dependente_pkey"`,
      );
      await queryRunner.query(
        `ALTER TABLE "espectador" DROP CONSTRAINT IF EXISTS "espectador_pkey"`,
      );
      await queryRunner.query(`ALTER TABLE "dependente" DROP COLUMN "id_dependente"`);
      await queryRunner.query(
        `ALTER TABLE "dependente" RENAME COLUMN "id_dependente_uuid" TO "id_dependente"`,
      );
      await queryRunner.query(
        `ALTER TABLE "dependente" ADD PRIMARY KEY ("id_dependente")`,
      );
      await queryRunner.query(`ALTER TABLE "dependente" DROP COLUMN "id_espectador"`);
      await queryRunner.query(
        `ALTER TABLE "dependente" RENAME COLUMN "id_espectador_uuid" TO "id_espectador"`,
      );
      await queryRunner.query(`ALTER TABLE "espectador" DROP COLUMN "id_espectador"`);
      await queryRunner.query(
        `ALTER TABLE "espectador" RENAME COLUMN "id_espectador_uuid" TO "id_espectador"`,
      );
      await queryRunner.query(
        `ALTER TABLE "espectador" ADD PRIMARY KEY ("id_espectador")`,
      );
      await queryRunner.query(`ALTER TABLE "dependente" ALTER COLUMN "id_espectador" SET NOT NULL`);
      await queryRunner.query(
        `CREATE INDEX "idx_dependente_espectador" ON "dependente" ("id_espectador")`,
      );
      await queryRunner.query(
        `ALTER TABLE "dependente" ADD CONSTRAINT "fk_dependente_espectador" FOREIGN KEY ("id_espectador") REFERENCES "espectador" ("id_espectador")`,
      );
    }
  }

  private async colunaEhUuid(
    queryRunner: QueryRunner,
    tabela: string,
    coluna: string,
  ): Promise<boolean> {
    const resultado = (await queryRunner.query(
      `SELECT data_type FROM information_schema.columns WHERE table_name = $1 AND column_name = $2`,
      [tabela, coluna],
    )) as Array<{ data_type: string }>;
    return resultado[0]?.data_type === 'uuid';
  }
}
