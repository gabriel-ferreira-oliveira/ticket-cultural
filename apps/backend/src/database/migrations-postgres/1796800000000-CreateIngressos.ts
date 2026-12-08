import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateIngressos1796800000000 implements MigrationInterface {
  name = 'CreateIngressos1796800000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "ingressos" (
        "id" SERIAL NOT NULL,
        "version" integer NOT NULL,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        "deletedAt" TIMESTAMP,
        "ultimoUsuarioId" integer,
        "evento_id" varchar(64) NOT NULL,
        "evento_titulo" varchar(200) NOT NULL,
        "evento_inicio" TIMESTAMP NOT NULL,
        "evento_fim" TIMESTAMP NOT NULL,
        "espectador_id" integer NOT NULL,
        "titular_nome" varchar(200) NOT NULL,
        "titular_cpf" varchar(11) NOT NULL,
        "numero" varchar(20) NOT NULL,
        "status" varchar(20) NOT NULL DEFAULT 'VALIDO',
        "emitido_em" TIMESTAMP NOT NULL,
        "cancelado_em" TIMESTAMP,
        "usuario_emissor_id" integer NOT NULL,
        "usuario_cancelamento_id" integer,
        "motivo_cancelamento" varchar(200),
        "vias_impressas" integer NOT NULL DEFAULT 1,
        "ingresso_origem_id" integer,
        CONSTRAINT "PK_ingressos" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_ingressos_status" CHECK ("status" IN ('VALIDO', 'CANCELADO')),
        CONSTRAINT "FK_ingressos_origem" FOREIGN KEY ("ingresso_origem_id")
          REFERENCES "ingressos"("id") ON DELETE SET NULL
      )`,
    );

    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_ingressos_numero" ON "ingressos" ("numero")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_ingressos_evento_espectador_valido"
        ON "ingressos" ("evento_id", "espectador_id")
        WHERE "status" = 'VALIDO'`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ingressos_evento_status"
        ON "ingressos" ("evento_id", "status")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ingressos_titular_cpf" ON "ingressos" ("titular_cpf")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ingressos_titular_nome" ON "ingressos" ("titular_nome")`,
    );

    await queryRunner.query(
      `CREATE SEQUENCE IF NOT EXISTS "ingressos_numero_seq" START 1`,
    );

    await queryRunner.query(
      `CREATE TABLE "ingressos_dependentes" (
        "id" SERIAL NOT NULL,
        "version" integer NOT NULL,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        "deletedAt" TIMESTAMP,
        "ultimoUsuarioId" integer,
        "ingresso_id" integer NOT NULL,
        "dependente_id" integer NOT NULL,
        "dependente_nome" varchar(200) NOT NULL,
        "grau_parentesco" varchar(50),
        CONSTRAINT "PK_ingressos_dependentes" PRIMARY KEY ("id"),
        CONSTRAINT "FK_ingressos_dependentes_ingresso"
          FOREIGN KEY ("ingresso_id") REFERENCES "ingressos"("id")
          ON DELETE CASCADE
      )`,
    );

    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_ingressos_dependentes_ingresso_dependente"
        ON "ingressos_dependentes" ("ingresso_id", "dependente_id")`,
    );

    await queryRunner.query(
      `CREATE TABLE "ingressos_assentos" (
        "id" SERIAL NOT NULL,
        "version" integer NOT NULL,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        "deletedAt" TIMESTAMP,
        "ultimoUsuarioId" integer,
        "ingresso_id" integer NOT NULL,
        "evento_id" varchar(64) NOT NULL,
        "assento_id" uuid NOT NULL,
        "assento_identificacao" varchar(10) NOT NULL,
        "assento_tipo" varchar(20) NOT NULL,
        "ingresso_dependente_id" integer,
        "status" varchar(20) NOT NULL DEFAULT 'VALIDO',
        CONSTRAINT "PK_ingressos_assentos" PRIMARY KEY ("id"),
        CONSTRAINT "CHK_ingressos_assentos_status"
          CHECK ("status" IN ('VALIDO', 'CANCELADO')),
        CONSTRAINT "FK_ingressos_assentos_ingresso"
          FOREIGN KEY ("ingresso_id") REFERENCES "ingressos"("id")
          ON DELETE CASCADE,
        CONSTRAINT "FK_ingressos_assentos_assento"
          FOREIGN KEY ("assento_id") REFERENCES "assentos"("id")
          ON DELETE RESTRICT,
        CONSTRAINT "FK_ingressos_assentos_dependente"
          FOREIGN KEY ("ingresso_dependente_id")
          REFERENCES "ingressos_dependentes"("id") ON DELETE SET NULL
      )`,
    );

    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_ingressos_assentos_evento_assento_valido"
        ON "ingressos_assentos" ("evento_id", "assento_id")
        WHERE "status" = 'VALIDO'`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ingressos_assentos_ingresso"
        ON "ingressos_assentos" ("ingresso_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ingressos_assentos_dependente"
        ON "ingressos_assentos" ("ingresso_dependente_id")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE IF EXISTS "ingressos_assentos"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "ingressos_dependentes"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "ingressos"`);
    await queryRunner.query(
      `DROP SEQUENCE IF EXISTS "ingressos_numero_seq"`,
    );
  }
}
