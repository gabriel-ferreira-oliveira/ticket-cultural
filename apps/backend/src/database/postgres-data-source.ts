import { join } from 'path';
import { DataSource } from 'typeorm';
import type { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';
import { Perfil } from '../perfis/entities/perfil.entity';
import { Funcionalidade } from '../perfis/entities/funcionalidade.entity';
import { FuncionalidadeAcao } from '../perfis/entities/funcionalidade-acao.entity';
import { Pessoa } from '../users/infrastructure/persistence/entities/pessoa.orm-entity';
import { FuncionarioOrmEntity } from '../users/infrastructure/persistence/entities/funcionario.orm-entity';
import { UsuarioOrmEntity } from '../users/infrastructure/persistence/entities/usuario.orm-entity';
import { Assento } from '../assentos/entities/assento.entity';
import { BloqueioAssento } from '../assentos/entities/bloqueio-assento.entity';
import { Ingresso } from '../ingressos/entities/ingresso.entity';
import { IngressoAssento } from '../ingressos/entities/ingresso-assento.entity';
import { IngressoDependente } from '../ingressos/entities/ingresso-dependente.entity';
import { LogAuditoria } from '../common/audit/entities/log-auditoria.entity';
import { LogAcesso } from '../auditoria/infrastructure/entities/log-acesso.entity';
import { RecuperacaoSenha } from '../auth/infrastructure/entities/recuperacao-senha.entity';
import { DashboardSettings } from '../dashboard/infrastructure/entities/dashboard-settings.entity';
import { DashboardAccessLog } from '../dashboard/infrastructure/entities/dashboard-access-log.entity';
import { EspectadorEntity } from '../espectadores/entities/espectador.entity';
import { DependenteEntity } from '../espectadores/entities/dependente.entity';
import { TipoDeficienciaEntity } from '../espectadores/entities/tipo-deficiencia.entity';
import { Evento } from '../evento/entities/evento.entity';
import { Organizador } from '../organizadores/organizador.entity';

const isTest = process.env.NODE_ENV === 'test';

export const postgresDataSourceOptions: PostgresConnectionOptions = {
  type: 'postgres',
  host: process.env.DB_HOST ?? '127.0.0.1',
  port: Number(process.env.DB_PORT ?? 5432),
  username: process.env.DB_USER ?? 'postgres',
  password: process.env.DB_PASSWORD ?? 'postgres',
  database: isTest
    ? (process.env.DB_NAME_TEST ?? 'ticket_cultural_test')
    : (process.env.DB_NAME ?? 'ticket_cultural'),
  entities: [
    Perfil,
    Funcionalidade,
    FuncionalidadeAcao,
    Pessoa,
    FuncionarioOrmEntity,
    UsuarioOrmEntity,
    Assento,
    Evento,
    Organizador,
    BloqueioAssento,
    Ingresso,
    IngressoAssento,
    IngressoDependente,
    LogAuditoria,
    LogAcesso,
    RecuperacaoSenha,
    DashboardSettings,
    DashboardAccessLog,
    EspectadorEntity,
    DependenteEntity,
    TipoDeficienciaEntity,
  ],
  migrations: [join(__dirname, 'migrations-postgres', '*{.ts,.js}')],
  synchronize: isTest,
  dropSchema: isTest,
  migrationsRun: !isTest,
  logging: ['error', 'warn', 'migration'],
};

export default new DataSource(postgresDataSourceOptions);
