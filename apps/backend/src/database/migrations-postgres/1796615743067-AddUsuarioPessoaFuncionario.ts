import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddUsuarioPessoaFuncionario1796615743067 implements MigrationInterface {
  name = 'AddUsuarioPessoaFuncionario1796615743067';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "Pessoa" ("id_pessoa" SERIAL NOT NULL, "nome" character varying(200) NOT NULL, "data_nascimento" date NOT NULL, "cpf" character varying(200) NOT NULL, "cep" character varying(200) NOT NULL, "telefone" character varying(200) NOT NULL, "endereco" character varying(200) NOT NULL, "bairro" character varying(200) NOT NULL, "sexo" character varying(200), CONSTRAINT "PK_5847c71eb992e8c59c16609e071" PRIMARY KEY ("id_pessoa"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "Funcionario" ("id_funcionario" SERIAL NOT NULL, "id_pessoa" integer NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "deletedAt" TIMESTAMP, CONSTRAINT "UQ_e194b63215e2fa198b170be237d" UNIQUE ("id_pessoa"), CONSTRAINT "REL_e194b63215e2fa198b170be237" UNIQUE ("id_pessoa"), CONSTRAINT "PK_48f02a922d60a6382752e8d47ef" PRIMARY KEY ("id_funcionario"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "Usuario" ("id_usuario" SERIAL NOT NULL, "id_funcionario" integer NOT NULL, "senha_hash" character varying(255) NOT NULL, "id_perfil" integer NOT NULL, "deletedAt" TIMESTAMP, "email" character varying(254) NOT NULL, "isSenhaTrocada" boolean NOT NULL DEFAULT false, "versao_token" integer NOT NULL DEFAULT '0', CONSTRAINT "UQ_8fe2f3a9db2019389ee782ee48a" UNIQUE ("id_funcionario"), CONSTRAINT "UQ_c2591f33cb2c9e689e241dda91f" UNIQUE ("email"), CONSTRAINT "REL_8fe2f3a9db2019389ee782ee48" UNIQUE ("id_funcionario"), CONSTRAINT "PK_bba91c47ac2937456c51de1d029" PRIMARY KEY ("id_usuario"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "funcionalidades" DROP COLUMN "ultimoUsuarioId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "funcionalidades" ADD "ultimoUsuarioId" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "funcionalidades_acoes" DROP COLUMN "ultimoUsuarioId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "funcionalidades_acoes" ADD "ultimoUsuarioId" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "perfis_funcionalidades_acoes" DROP CONSTRAINT "FK_fa0d261aa02874f0a69404039dc"`,
    );
    await queryRunner.query(
      `ALTER TABLE "users_perfis" DROP CONSTRAINT IF EXISTS "FK_5a1093718df3aea677ed914fa1d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "perfis" DROP CONSTRAINT "PK_7502d953951e75abea461c12741"`,
    );
    await queryRunner.query(`ALTER TABLE "perfis" DROP COLUMN "id"`);
    await queryRunner.query(`ALTER TABLE "perfis" ADD "id" SERIAL NOT NULL`);
    await queryRunner.query(
      `ALTER TABLE "perfis" ADD CONSTRAINT "PK_7502d953951e75abea461c12741" PRIMARY KEY ("id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "perfis" DROP COLUMN "ultimoUsuarioId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "perfis" ADD "ultimoUsuarioId" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "assentos" DROP COLUMN "ultimoUsuarioId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "assentos" ADD "ultimoUsuarioId" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "bloqueios_assento" DROP COLUMN "ultimoUsuarioId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "bloqueios_assento" ADD "ultimoUsuarioId" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "bloqueios_assento" DROP COLUMN "usuarioId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "bloqueios_assento" ADD "usuarioId" integer NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "bloqueios_assento" DROP COLUMN "usuarioDesbloqueioId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "bloqueios_assento" ADD "usuarioDesbloqueioId" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "log_auditoria" DROP COLUMN "usuarioId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "log_auditoria" ADD "usuarioId" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "dashboard_settings" DROP COLUMN "ultimoUsuarioId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "dashboard_settings" ADD "ultimoUsuarioId" integer`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_dashboard_access_log_user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "dashboard_access_log" DROP COLUMN "userId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "dashboard_access_log" ADD "userId" integer`,
    );
    await queryRunner.query(
      `ALTER TABLE "perfis_funcionalidades_acoes" DROP CONSTRAINT "PK_385054e34b4cc6b85f3002c9205"`,
    );
    await queryRunner.query(
      `ALTER TABLE "perfis_funcionalidades_acoes" ADD CONSTRAINT "PK_dffff40beedf1f401af5fa32247" PRIMARY KEY ("funcionalidade_acao_id")`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_fa0d261aa02874f0a69404039d"`,
    );
    await queryRunner.query(
      `ALTER TABLE "perfis_funcionalidades_acoes" DROP COLUMN "perfil_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "perfis_funcionalidades_acoes" ADD "perfil_id" integer NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "perfis_funcionalidades_acoes" DROP CONSTRAINT "PK_dffff40beedf1f401af5fa32247"`,
    );
    await queryRunner.query(
      `ALTER TABLE "perfis_funcionalidades_acoes" ADD CONSTRAINT "PK_385054e34b4cc6b85f3002c9205" PRIMARY KEY ("funcionalidade_acao_id", "perfil_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_dashboard_access_log_user_id" ON "dashboard_access_log" ("userId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_fa0d261aa02874f0a69404039d" ON "perfis_funcionalidades_acoes" ("perfil_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "Funcionario" ADD CONSTRAINT "FK_e194b63215e2fa198b170be237d" FOREIGN KEY ("id_pessoa") REFERENCES "Pessoa"("id_pessoa") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "Usuario" ADD CONSTRAINT "FK_8fe2f3a9db2019389ee782ee48a" FOREIGN KEY ("id_funcionario") REFERENCES "Funcionario"("id_funcionario") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "Usuario" ADD CONSTRAINT "FK_40970ed5e3da55059a51210332b" FOREIGN KEY ("id_perfil") REFERENCES "perfis"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "perfis_funcionalidades_acoes" ADD CONSTRAINT "FK_fa0d261aa02874f0a69404039dc" FOREIGN KEY ("perfil_id") REFERENCES "perfis"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "perfis_funcionalidades_acoes" DROP CONSTRAINT "FK_fa0d261aa02874f0a69404039dc"`,
    );
    await queryRunner.query(
      `ALTER TABLE "Usuario" DROP CONSTRAINT "FK_40970ed5e3da55059a51210332b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "Usuario" DROP CONSTRAINT "FK_8fe2f3a9db2019389ee782ee48a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "Funcionario" DROP CONSTRAINT "FK_e194b63215e2fa198b170be237d"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_fa0d261aa02874f0a69404039d"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_dashboard_access_log_user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "perfis_funcionalidades_acoes" DROP CONSTRAINT "PK_385054e34b4cc6b85f3002c9205"`,
    );
    await queryRunner.query(
      `ALTER TABLE "perfis_funcionalidades_acoes" ADD CONSTRAINT "PK_dffff40beedf1f401af5fa32247" PRIMARY KEY ("funcionalidade_acao_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "perfis_funcionalidades_acoes" DROP COLUMN "perfil_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "perfis_funcionalidades_acoes" ADD "perfil_id" uuid NOT NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_fa0d261aa02874f0a69404039d" ON "perfis_funcionalidades_acoes" ("perfil_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "perfis_funcionalidades_acoes" DROP CONSTRAINT "PK_dffff40beedf1f401af5fa32247"`,
    );
    await queryRunner.query(
      `ALTER TABLE "perfis_funcionalidades_acoes" ADD CONSTRAINT "PK_385054e34b4cc6b85f3002c9205" PRIMARY KEY ("perfil_id", "funcionalidade_acao_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "dashboard_access_log" DROP COLUMN "userId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "dashboard_access_log" ADD "userId" character varying(36)`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_dashboard_access_log_user_id" ON "dashboard_access_log" ("userId") `,
    );
    await queryRunner.query(
      `ALTER TABLE "dashboard_settings" DROP COLUMN "ultimoUsuarioId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "dashboard_settings" ADD "ultimoUsuarioId" character varying(36)`,
    );
    await queryRunner.query(
      `ALTER TABLE "log_auditoria" DROP COLUMN "usuarioId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "log_auditoria" ADD "usuarioId" character varying(36)`,
    );
    await queryRunner.query(
      `ALTER TABLE "bloqueios_assento" DROP COLUMN "usuarioDesbloqueioId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "bloqueios_assento" ADD "usuarioDesbloqueioId" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "bloqueios_assento" DROP COLUMN "usuarioId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "bloqueios_assento" ADD "usuarioId" uuid NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "bloqueios_assento" DROP COLUMN "ultimoUsuarioId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "bloqueios_assento" ADD "ultimoUsuarioId" character varying(36)`,
    );
    await queryRunner.query(
      `ALTER TABLE "assentos" DROP COLUMN "ultimoUsuarioId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "assentos" ADD "ultimoUsuarioId" character varying(36)`,
    );
    await queryRunner.query(
      `ALTER TABLE "perfis" DROP COLUMN "ultimoUsuarioId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "perfis" ADD "ultimoUsuarioId" character varying(36)`,
    );
    await queryRunner.query(
      `ALTER TABLE "perfis" DROP CONSTRAINT "PK_7502d953951e75abea461c12741"`,
    );
    await queryRunner.query(`ALTER TABLE "perfis" DROP COLUMN "id"`);
    await queryRunner.query(
      `ALTER TABLE "perfis" ADD "id" uuid NOT NULL DEFAULT uuid_generate_v4()`,
    );
    await queryRunner.query(
      `ALTER TABLE "perfis" ADD CONSTRAINT "PK_7502d953951e75abea461c12741" PRIMARY KEY ("id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "users_perfis" ADD CONSTRAINT "FK_5a1093718df3aea677ed914fa1d" FOREIGN KEY ("perfisId") REFERENCES "perfis"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "perfis_funcionalidades_acoes" ADD CONSTRAINT "FK_fa0d261aa02874f0a69404039dc" FOREIGN KEY ("perfil_id") REFERENCES "perfis"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "funcionalidades_acoes" DROP COLUMN "ultimoUsuarioId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "funcionalidades_acoes" ADD "ultimoUsuarioId" character varying(36)`,
    );
    await queryRunner.query(
      `ALTER TABLE "funcionalidades" DROP COLUMN "ultimoUsuarioId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "funcionalidades" ADD "ultimoUsuarioId" character varying(36)`,
    );
    await queryRunner.query(`DROP TABLE "Usuario"`);
    await queryRunner.query(`DROP TABLE "Funcionario"`);
    await queryRunner.query(`DROP TABLE "Pessoa"`);
  }
}
