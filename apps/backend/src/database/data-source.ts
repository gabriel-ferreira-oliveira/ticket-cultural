import { join } from 'path';
import { DataSource, DataSourceOptions } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { Perfil } from '../perfis/entities/perfil.entity';
import { Funcionalidade } from '../perfis/entities/funcionalidade.entity';
import { FuncionalidadeAcao } from '../perfis/entities/funcionalidade-acao.entity';
import { FuncionarioOrmEntity } from '../users/infrastructure/persistence/entities/funcionario.orm-entity';
import { UsuarioOrmEntity } from '../users/infrastructure/persistence/entities/usuario.orm-entity';
import { Pessoa } from '../users/infrastructure/persistence/entities/pessoa.orm-entity';

export const dataSourceOptions: DataSourceOptions = {
  type: 'postgres',
  host: process.env.DATABASE_HOST || 'localhost',
  port: Number(process.env.DATABASE_PORT ?? 5432),
  username: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASSWORD,
  database: process.env.DATABASE_NAME,
import { Categoria } from '../categorias/entities/categoria.entity';
import { Filme } from '../filmes/entities/filme.entity';
import { Assento } from '../assentos/entities/assento.entity';
import { BloqueioAssento } from '../assentos/entities/bloqueio-assento.entity';
import { LogAuditoria } from '../common/audit/entities/log-auditoria.entity';
import { DashboardSettings } from '../dashboard/infrastructure/entities/dashboard-settings.entity';
import { DashboardAccessLog } from '../dashboard/infrastructure/entities/dashboard-access-log.entity';
import { postgresDataSourceOptions } from './postgres-data-source';

const sqliteDataSourceOptions: DataSourceOptions = {
  type: 'sqlite',
  database: process.env.DATABASE_NAME || 'database.sqlite',
  entities: [
    User,
    Perfil,
    Funcionalidade,
    FuncionalidadeAcao,
    Pessoa,
    FuncionarioOrmEntity,
    UsuarioOrmEntity,
    Categoria,
    Filme,
    Assento,
    BloqueioAssento,
    LogAuditoria,
    DashboardSettings,
    DashboardAccessLog,
  ],
  migrations: [join(__dirname, 'migrations', 'postgres', '*{.ts,.js}')],
  synchronize: false,
  migrationsRun: false,
  logging: ['error', 'warn', 'migration'],
};

/**
 * Testes usam SQLite em memória para velocidade.
 * Desenvolvimento e produção usam PostgreSQL.
 */
export const dataSourceOptions: DataSourceOptions =
  process.env.NODE_ENV === 'test'
    ? sqliteDataSourceOptions
    : postgresDataSourceOptions;

export default new DataSource(dataSourceOptions);
