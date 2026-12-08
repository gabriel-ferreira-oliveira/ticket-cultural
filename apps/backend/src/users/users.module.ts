import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { GERADOR_HASH_SENHA_PORT } from '../auth/application/ports/gerador-hash-senha.port';
import type { GeradorHashSenhaPort } from '../auth/application/ports/gerador-hash-senha.port';
import { BcryptGeradorHashSenhaAdapter } from '../auth/infrastructure/adapters/bcrypt-gerador-hash-senha.adapter';
import { AuditoriaModule } from '../auditoria/auditoria.module';
import { LOG_AUDITORIA_PORT } from '../auditoria/application/ports/log-auditoria.port';
import type { LogAuditoriaPort } from '../auditoria/application/ports/log-auditoria.port';
import type { CachePermissoesUsuarioPort } from '../perfis/application/ports/cache-permissoes-usuario.port';
import { USUARIO_REPOSITORY_PORT } from './application/ports/usuario-repository.port';
import type { UsuarioRepositoryPort } from './application/ports/usuario-repository.port';
import {
  USUARIO_ADMINISTRACAO_REPOSITORIO_PORT,
  type UsuarioAdministracaoRepositorioPort,
} from './application/ports/usuario-administracao-repositorio.port';
import { CadastrarUsuarioUseCase } from './application/use-cases/cadastrar-usuario.use-case';
import { ConsultarUsuariosUseCase } from './application/use-cases/consultar-usuarios.use-case';
import { AtualizarUsuarioUseCase } from './application/use-cases/atualizar-usuario.use-case';
import { AlterarStatusUsuarioUseCase } from './application/use-cases/alterar-status-usuario.use-case';
import { RedefinirSenhaAdministrativa } from './application/use-cases/redefinir-senha-administrativa.use-case';
import { UsersController } from './users.controller';
import { TypeOrmUsuarioRepositoryAdapter } from './infrastructure/adapters/typeorm-usuario-repository.adapter';
import { PermissionsServiceCacheUsuarioAdapter } from './infrastructure/adapters/permissions-service-cache-usuario.adapter';
import { CACHE_PERMISSOES_USUARIO_PORT } from '../perfis/application/ports/cache-permissoes-usuario.port';

@Module({
  imports: [AuthModule, AuditoriaModule],
  controllers: [UsersController],
  providers: [
    TypeOrmUsuarioRepositoryAdapter,
    {
      provide: USUARIO_REPOSITORY_PORT,
      useExisting: TypeOrmUsuarioRepositoryAdapter,
    },
    {
      provide: USUARIO_ADMINISTRACAO_REPOSITORIO_PORT,
      useExisting: TypeOrmUsuarioRepositoryAdapter,
    },
    {
      provide: GERADOR_HASH_SENHA_PORT,
      useClass: BcryptGeradorHashSenhaAdapter,
    },
    {
      provide: CACHE_PERMISSOES_USUARIO_PORT,
      useClass: PermissionsServiceCacheUsuarioAdapter,
    },
    {
      provide: CadastrarUsuarioUseCase,
      useFactory: (
        repositorio: UsuarioRepositoryPort,
        geradorHash: GeradorHashSenhaPort,
        logAuditoria: LogAuditoriaPort,
      ) => new CadastrarUsuarioUseCase(repositorio, geradorHash, logAuditoria),
      inject: [
        USUARIO_REPOSITORY_PORT,
        GERADOR_HASH_SENHA_PORT,
        LOG_AUDITORIA_PORT,
      ],
    },
    {
      provide: ConsultarUsuariosUseCase,
      useFactory: (repositorio: UsuarioAdministracaoRepositorioPort) =>
        new ConsultarUsuariosUseCase(repositorio),
      inject: [USUARIO_ADMINISTRACAO_REPOSITORIO_PORT],
    },
    {
      provide: AtualizarUsuarioUseCase,
      useFactory: (
        repositorio: UsuarioAdministracaoRepositorioPort,
        logAuditoria: LogAuditoriaPort,
        cache: CachePermissoesUsuarioPort,
      ) => new AtualizarUsuarioUseCase(repositorio, logAuditoria, cache),
      inject: [
        USUARIO_ADMINISTRACAO_REPOSITORIO_PORT,
        LOG_AUDITORIA_PORT,
        CACHE_PERMISSOES_USUARIO_PORT,
      ],
    },
    {
      provide: AlterarStatusUsuarioUseCase,
      useFactory: (
        repositorio: UsuarioAdministracaoRepositorioPort,
        logAuditoria: LogAuditoriaPort,
        cache: CachePermissoesUsuarioPort,
      ) => new AlterarStatusUsuarioUseCase(repositorio, logAuditoria, cache),
      inject: [
        USUARIO_ADMINISTRACAO_REPOSITORIO_PORT,
        LOG_AUDITORIA_PORT,
        CACHE_PERMISSOES_USUARIO_PORT,
      ],
    },
    {
      provide: RedefinirSenhaAdministrativa,
      useFactory: (
        repositorio: UsuarioAdministracaoRepositorioPort,
        geradorHash: GeradorHashSenhaPort,
        logAuditoria: LogAuditoriaPort,
        cache: CachePermissoesUsuarioPort,
      ) =>
        new RedefinirSenhaAdministrativa(
          repositorio,
          geradorHash,
          logAuditoria,
          cache,
        ),
      inject: [
        USUARIO_ADMINISTRACAO_REPOSITORIO_PORT,
        GERADOR_HASH_SENHA_PORT,
        LOG_AUDITORIA_PORT,
        CACHE_PERMISSOES_USUARIO_PORT,
      ],
    },
  ],
})
export class UsersModule {}
