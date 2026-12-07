import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1796494744779 implements MigrationInterface {
  name = 'InitialSchema1796494744779';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);
    await queryRunner.query(
      `CREATE TABLE "funcionalidades" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "version" integer NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP, "ultimoUsuarioId" character varying(36), "nome" character varying(100) NOT NULL, CONSTRAINT "PK_1cdcf3dccb45b5df902d4eff8e0" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_funcionalidades_nome_ativo" ON "funcionalidades" ("nome") WHERE "deletedAt" IS NULL`,
    );
    await queryRunner.query(
      `CREATE TABLE "funcionalidades_acoes" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "version" integer NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP, "ultimoUsuarioId" character varying(36), "funcionalidadeId" uuid NOT NULL, "acao" character varying(100) NOT NULL, CONSTRAINT "PK_038b8c28c5fd01b3e8ad695e79d" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_funcionalidades_acoes_unique_ativo" ON "funcionalidades_acoes" ("funcionalidadeId", "acao") WHERE "deletedAt" IS NULL`,
    );
    await queryRunner.query(
      `CREATE TABLE "perfis" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "version" integer NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP, "ultimoUsuarioId" character varying(36), "nome" character varying(100) NOT NULL, "ativo" boolean NOT NULL DEFAULT true, "sistema" boolean NOT NULL DEFAULT false, CONSTRAINT "PK_7502d953951e75abea461c12741" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_perfis_nome_ativo" ON "perfis" ("nome") WHERE "deletedAt" IS NULL`,
    );
    await queryRunner.query(
      `CREATE TABLE "users" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "version" integer NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP, "ultimoUsuarioId" character varying(36), "email" character varying NOT NULL, "nome" character varying NOT NULL, "senha" character varying NOT NULL, "ativo" boolean NOT NULL DEFAULT false, CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "categorias" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "version" integer NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP, "ultimoUsuarioId" character varying(36), "nome" character varying(100) NOT NULL, "ativo" boolean NOT NULL DEFAULT true, "valor" integer, CONSTRAINT "PK_3886a26251605c571c6b4f861fe" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_categorias_nome_ativo" ON "categorias" ("nome") WHERE "deletedAt" IS NULL`,
    );
    await queryRunner.query(
      `CREATE TABLE "filmes" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "version" integer NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP, "ultimoUsuarioId" character varying(36), "titulo" character varying(200) NOT NULL, "ano" integer NOT NULL, "diretor" character varying(150) NOT NULL, "duracao" integer NOT NULL, "sinopse" text NOT NULL, "generos" text NOT NULL, "ativo" boolean NOT NULL DEFAULT true, CONSTRAINT "PK_e7531027ca859ab4acb3a313658" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_filmes_titulo_ano_ativo" ON "filmes" ("titulo", "ano") WHERE "deletedAt" IS NULL`,
    );
    await queryRunner.query(
      `CREATE TABLE "assentos" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "version" integer NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP, "ultimoUsuarioId" character varying(36), "fila" character varying(3) NOT NULL, "numero" integer NOT NULL, "tipo" character varying(20) NOT NULL, "preferencial" boolean NOT NULL DEFAULT false, CONSTRAINT "PK_1f1befa3a9d45a7d44acc598c4a" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_assentos_fila_numero" ON "assentos" ("fila", "numero") `,
    );
    await queryRunner.query(
      `CREATE TABLE "bloqueios_assento" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "version" integer NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP, "ultimoUsuarioId" character varying(36), "assentoId" uuid NOT NULL, "eventoId" uuid, "motivo" character varying(20) NOT NULL, "abrangencia" character varying(20) NOT NULL, "observacao" character varying(200), "usuarioId" uuid NOT NULL, "bloqueadoEm" TIMESTAMP NOT NULL, "desbloqueadoEm" TIMESTAMP, "usuarioDesbloqueioId" uuid, CONSTRAINT "PK_eeef2bf4082cd2a4b9f1db0fe73" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_bloqueios_assento_ativo" ON "bloqueios_assento" ("assentoId") WHERE "desbloqueadoEm" IS NULL`,
    );
    await queryRunner.query(
      `CREATE TABLE "log_auditoria" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "usuarioId" character varying(36), "acao" character varying(50) NOT NULL, "recurso" character varying(50) NOT NULL, "recursoId" character varying(36) NOT NULL, "valoresAnteriores" text, "valoresNovos" text, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "correlationId" character varying(64), CONSTRAINT "PK_e26d8eb1eef5936223c2a7d1762" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "perfis_funcionalidades_acoes" ("perfil_id" uuid NOT NULL, "funcionalidade_acao_id" uuid NOT NULL, CONSTRAINT "PK_385054e34b4cc6b85f3002c9205" PRIMARY KEY ("perfil_id", "funcionalidade_acao_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_fa0d261aa02874f0a69404039d" ON "perfis_funcionalidades_acoes" ("perfil_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_dffff40beedf1f401af5fa3224" ON "perfis_funcionalidades_acoes" ("funcionalidade_acao_id") `,
    );
    await queryRunner.query(
      `CREATE TABLE "users_perfis" ("usersId" uuid NOT NULL, "perfisId" uuid NOT NULL, CONSTRAINT "PK_d8f0a84983119184ebb85d1bb50" PRIMARY KEY ("usersId", "perfisId"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_d4abdc652716de4db8f840644d" ON "users_perfis" ("usersId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_5a1093718df3aea677ed914fa1" ON "users_perfis" ("perfisId") `,
    );
    await queryRunner.query(
      `CREATE TABLE "filmes_categorias" ("filme_id" uuid NOT NULL, "categoria_id" uuid NOT NULL, CONSTRAINT "PK_f040f1c18e7ec533cc6b8ab13d7" PRIMARY KEY ("filme_id", "categoria_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_a35762925d24fe7d3212369c91" ON "filmes_categorias" ("filme_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_7e1869b49eb8d2a8b9f0603ca1" ON "filmes_categorias" ("categoria_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "funcionalidades_acoes" ADD CONSTRAINT "FK_5da4d7ae425d4a90c079db82784" FOREIGN KEY ("funcionalidadeId") REFERENCES "funcionalidades"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "bloqueios_assento" ADD CONSTRAINT "FK_c8296b778f2ac655489adbbb843" FOREIGN KEY ("assentoId") REFERENCES "assentos"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "perfis_funcionalidades_acoes" ADD CONSTRAINT "FK_fa0d261aa02874f0a69404039dc" FOREIGN KEY ("perfil_id") REFERENCES "perfis"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "perfis_funcionalidades_acoes" ADD CONSTRAINT "FK_dffff40beedf1f401af5fa32247" FOREIGN KEY ("funcionalidade_acao_id") REFERENCES "funcionalidades_acoes"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "users_perfis" ADD CONSTRAINT "FK_d4abdc652716de4db8f840644d9" FOREIGN KEY ("usersId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "users_perfis" ADD CONSTRAINT "FK_5a1093718df3aea677ed914fa1d" FOREIGN KEY ("perfisId") REFERENCES "perfis"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "filmes_categorias" ADD CONSTRAINT "FK_a35762925d24fe7d3212369c91d" FOREIGN KEY ("filme_id") REFERENCES "filmes"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "filmes_categorias" ADD CONSTRAINT "FK_7e1869b49eb8d2a8b9f0603ca16" FOREIGN KEY ("categoria_id") REFERENCES "categorias"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "filmes_categorias" DROP CONSTRAINT "FK_7e1869b49eb8d2a8b9f0603ca16"`,
    );
    await queryRunner.query(
      `ALTER TABLE "filmes_categorias" DROP CONSTRAINT "FK_a35762925d24fe7d3212369c91d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "users_perfis" DROP CONSTRAINT "FK_5a1093718df3aea677ed914fa1d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "users_perfis" DROP CONSTRAINT "FK_d4abdc652716de4db8f840644d9"`,
    );
    await queryRunner.query(
      `ALTER TABLE "perfis_funcionalidades_acoes" DROP CONSTRAINT "FK_dffff40beedf1f401af5fa32247"`,
    );
    await queryRunner.query(
      `ALTER TABLE "perfis_funcionalidades_acoes" DROP CONSTRAINT "FK_fa0d261aa02874f0a69404039dc"`,
    );
    await queryRunner.query(
      `ALTER TABLE "bloqueios_assento" DROP CONSTRAINT "FK_c8296b778f2ac655489adbbb843"`,
    );
    await queryRunner.query(
      `ALTER TABLE "funcionalidades_acoes" DROP CONSTRAINT "FK_5da4d7ae425d4a90c079db82784"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_7e1869b49eb8d2a8b9f0603ca1"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_a35762925d24fe7d3212369c91"`,
    );
    await queryRunner.query(`DROP TABLE "filmes_categorias"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_5a1093718df3aea677ed914fa1"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_d4abdc652716de4db8f840644d"`,
    );
    await queryRunner.query(`DROP TABLE "users_perfis"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_dffff40beedf1f401af5fa3224"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_fa0d261aa02874f0a69404039d"`,
    );
    await queryRunner.query(`DROP TABLE "perfis_funcionalidades_acoes"`);
    await queryRunner.query(`DROP TABLE "log_auditoria"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_bloqueios_assento_ativo"`,
    );
    await queryRunner.query(`DROP TABLE "bloqueios_assento"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_assentos_fila_numero"`);
    await queryRunner.query(`DROP TABLE "assentos"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_filmes_titulo_ano_ativo"`,
    );
    await queryRunner.query(`DROP TABLE "filmes"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_categorias_nome_ativo"`);
    await queryRunner.query(`DROP TABLE "categorias"`);
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_perfis_nome_ativo"`);
    await queryRunner.query(`DROP TABLE "perfis"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_funcionalidades_acoes_unique_ativo"`,
    );
    await queryRunner.query(`DROP TABLE "funcionalidades_acoes"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_funcionalidades_nome_ativo"`,
    );
    await queryRunner.query(`DROP TABLE "funcionalidades"`);
  }
}
