import { join } from 'path';
import { DataSource, DataSourceOptions } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { Perfil } from '../perfis/entities/perfil.entity';
import { Funcionalidade } from '../perfis/entities/funcionalidade.entity';
import { FuncionalidadeAcao } from '../perfis/entities/funcionalidade-acao.entity';
import { Categoria } from '../categorias/entities/categoria.entity';
import { Filme } from '../filmes/entities/filme.entity';
import { Assento } from '../assentos/entities/assento.entity';
import { BloqueioAssento } from '../assentos/entities/bloqueio-assento.entity';
import { LogAuditoria } from '../common/audit/entities/log-auditoria.entity';
import { DashboardSettings } from '../dashboard/infrastructure/entities/dashboard-settings.entity';
import { DashboardAccessLog } from '../dashboard/infrastructure/entities/dashboard-access-log.entity';

export const postgresDataSourceOptions: DataSourceOptions = {
  type: 'postgres',
  host: process.env.DB_HOST ?? '127.0.0.1',
  port: Number(process.env.DB_PORT ?? 5433),
  username: process.env.DB_USER ?? 'postgres',
  password: process.env.DB_PASSWORD ?? '',
  database: process.env.DB_NAME ?? 'ticket_cultural',
  entities: [
    User,
    Perfil,
    Funcionalidade,
    FuncionalidadeAcao,
    Categoria,
    Filme,
    Assento,
    BloqueioAssento,
    LogAuditoria,
    DashboardSettings,
    DashboardAccessLog,
  ],
  migrations: [join(__dirname, 'migrations-postgres', '*{.ts,.js}')],
  synchronize: false,
  migrationsRun: true,
  logging: ['error', 'warn', 'migration'],
};

export default new DataSource(postgresDataSourceOptions);
