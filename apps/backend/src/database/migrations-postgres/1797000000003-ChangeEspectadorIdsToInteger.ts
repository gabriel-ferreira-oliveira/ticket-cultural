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
    // Preserva o mapeamento dos identificadores para integrações e auditoria.
    await queryRunner.query(`CREATE TABLE "mapa_migracao_espectador" AS SELECT "id_espectador" AS "id_original", "id_espectador_int" AS "id_novo" FROM "espectador"`);
    await queryRunner.query(`CREATE TABLE "mapa_migracao_dependente" AS SELECT "id_dependente" AS "id_original", "id_dependente_int" AS "id_novo" FROM "dependente"`);
    const possuiIntermediaria = await queryRunner.hasTable('dependente_de_espectador');
    if (possuiIntermediaria) {
      await queryRunner.query(`DROP TRIGGER IF EXISTS "trg_sincronizar_dependente_espectador" ON "dependente"`);
      await this.converterReferencia(queryRunner, 'dependente_de_espectador', 'id_espectador', 'espectador', 'id_espectador');
      await this.converterReferencia(queryRunner, 'dependente_de_espectador', 'id_dependente', 'dependente', 'id_dependente');
    }
    const possuiIngressoLegado = await queryRunner.hasTable('ingresso');
    if (possuiIngressoLegado) await this.converterReferencia(queryRunner, 'ingresso', 'id_espectador', 'espectador', 'id_espectador');
    const possuiDependenteIngresso = await queryRunner.hasTable('dependente_ingresso');
    if (possuiDependenteIngresso) await this.converterReferencia(queryRunner, 'dependente_ingresso', 'id_dependente', 'dependente', 'id_dependente');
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
    if (possuiIntermediaria) {
      await queryRunner.query(`ALTER TABLE "dependente_de_espectador" ADD CONSTRAINT "dependente_de_espectador_id_espectador_fkey" FOREIGN KEY ("id_espectador") REFERENCES "espectador" ("id_espectador") ON DELETE RESTRICT`);
      await queryRunner.query(`ALTER TABLE "dependente_de_espectador" ADD CONSTRAINT "dependente_de_espectador_id_dependente_fkey" FOREIGN KEY ("id_dependente") REFERENCES "dependente" ("id_dependente") ON DELETE RESTRICT`);
      await queryRunner.query(`ALTER TABLE "dependente_de_espectador" ADD CONSTRAINT "dependente_de_espectador_id_dependente_key" UNIQUE ("id_dependente")`);
      await queryRunner.query(`CREATE TRIGGER "trg_sincronizar_dependente_espectador" AFTER INSERT OR UPDATE OF "id_espectador", "grau_parentesco" ON "dependente" FOR EACH ROW EXECUTE FUNCTION "sincronizar_dependente_espectador"()`);
    }
    if (possuiIngressoLegado) await queryRunner.query(`ALTER TABLE "ingresso" ADD CONSTRAINT "ingresso_id_espectador_fkey" FOREIGN KEY ("id_espectador") REFERENCES "espectador" ("id_espectador") ON DELETE RESTRICT`);
    if (possuiDependenteIngresso) await queryRunner.query(`ALTER TABLE "dependente_ingresso" ADD CONSTRAINT "dependente_ingresso_id_dependente_fkey" FOREIGN KEY ("id_dependente") REFERENCES "dependente" ("id_dependente") ON DELETE RESTRICT`);
  }

  private async converterReferencia(queryRunner: QueryRunner, tabela: string, coluna: string, origem: string, chave: string): Promise<void> {
    const table = await queryRunner.getTable(tabela);
    const campo = table?.findColumnByName(coluna);
    if (!table || !campo || campo.type !== 'uuid') throw new Error(`Referência ${tabela}.${coluna} não possui o tipo UUID esperado`);
    for (const fk of table.foreignKeys.filter((item) => item.columnNames.includes(coluna))) {
      await queryRunner.dropForeignKey(table, fk);
    }
    const nova = `${coluna}_novo`;
    await queryRunner.query(`ALTER TABLE "${tabela}" ADD COLUMN "${nova}" integer`);
    await queryRunner.query(`UPDATE "${tabela}" ref SET "${nova}" = origem."${chave}_int" FROM "${origem}" origem WHERE ref."${coluna}" = origem."${chave}"`);
    const semCorrespondencia = await queryRunner.query(`SELECT COUNT(*)::int AS total FROM "${tabela}" WHERE "${coluna}" IS NOT NULL AND "${nova}" IS NULL`) as Array<{ total: number }>;
    if (semCorrespondencia[0]?.total) throw new Error(`Referências sem correspondência em ${tabela}.${coluna}`);
    await queryRunner.query(`ALTER TABLE "${tabela}" DROP COLUMN "${coluna}"`);
    await queryRunner.query(`ALTER TABLE "${tabela}" RENAME COLUMN "${nova}" TO "${coluna}"`);
    if (!campo.isNullable) await queryRunner.query(`ALTER TABLE "${tabela}" ALTER COLUMN "${coluna}" SET NOT NULL`);
  }

  async down(): Promise<void> {
    throw new Error('Reversão automática indisponível: utilize os mapas de IDs para restaurar os vínculos com segurança.');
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
