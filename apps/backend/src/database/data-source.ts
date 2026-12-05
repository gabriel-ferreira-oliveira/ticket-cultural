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
  entities: [
    User,
    Perfil,
    Funcionalidade,
    FuncionalidadeAcao,
    Pessoa,
    FuncionarioOrmEntity,
    UsuarioOrmEntity,
  ],
  migrations: [join(__dirname, 'migrations', 'postgres', '*{.ts,.js}')],
  synchronize: false,
  migrationsRun: false,
  logging: ['error', 'warn', 'migration'],
};

export default new DataSource(dataSourceOptions);
