import { MigrationInterface, QueryRunner } from 'typeorm';

/** Catálogos novos que não substituem as tabelas existentes do projeto. */
export class CreateCatalogosDoSchema1797000000002 implements MigrationInterface {
  name = 'CreateCatalogosDoSchema1797000000002';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "organizador" (
        "id_organizador" integer PRIMARY KEY,
        "nome_organizador" varchar(40),
        "sigla" varchar(5),
        "telefone" varchar(13),
        "ativo" boolean
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "categoria" (
        "id_categoria" integer PRIMARY KEY,
        "nome_categoria" varchar(20),
        "ativo" boolean
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "necessidade" (
        "id_necessidade" integer PRIMARY KEY,
        "necessidade_descricao" varchar(30)
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "tipo_assento" (
        "id_tipo_assento" integer PRIMARY KEY,
        "tipo_assento" varchar(15)
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "entidade" (
        "id_entidade" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "nome_entidade" varchar(20)
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "acao" (
        "id_acao" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "nome_acao" varchar(10)
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "entidade_acao" (
        "id_entidade_acao" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "id_entidade" uuid,
        "id_acao" uuid,
        CONSTRAINT "fk_entidade_acao_entidade" FOREIGN KEY ("id_entidade")
          REFERENCES "entidade" ("id_entidade"),
        CONSTRAINT "fk_entidade_acao_acao" FOREIGN KEY ("id_acao")
          REFERENCES "acao" ("id_acao")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "tipo_token" (
        "id_tipo_token" integer PRIMARY KEY,
        "tipo_token" varchar(20)
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "token" (
        "id_token" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "data_expiracao" timestamp,
        "token" varchar(255) NOT NULL,
        "blacklisted" boolean,
        "id_tipo_token" integer,
        "id_usuario" integer,
        CONSTRAINT "fk_token_tipo" FOREIGN KEY ("id_tipo_token")
          REFERENCES "tipo_token" ("id_tipo_token"),
        CONSTRAINT "fk_token_usuario" FOREIGN KEY ("id_usuario")
          REFERENCES "Usuario" ("id_usuario")
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE "token"');
    await queryRunner.query('DROP TABLE "tipo_token"');
    await queryRunner.query('DROP TABLE "entidade_acao"');
    await queryRunner.query('DROP TABLE "acao"');
    await queryRunner.query('DROP TABLE "entidade"');
    await queryRunner.query('DROP TABLE "tipo_assento"');
    await queryRunner.query('DROP TABLE "necessidade"');
    await queryRunner.query('DROP TABLE "categoria"');
    await queryRunner.query('DROP TABLE "organizador"');
  }
}
