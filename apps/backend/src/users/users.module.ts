import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { User } from './entities/user.entity';
import { Perfil } from '../perfis/entities/perfil.entity';
import { AuthModule } from '../auth/auth.module';
import {
  ATIVACAO_USUARIO_PORT,
  AtivacaoUsuarioPort,
} from './application/ports/ativacao-usuario.port';
import { AtivarUsuario } from './application/use-cases/ativar-usuario.use-case';
import { ConsultarCrud } from '../common/crud/application/use-cases/consultar-crud.use-case';
import { ExecutarEscritaCrud } from '../common/crud/application/use-cases/executar-escrita-crud.use-case';
import {
  CRUD_ESCRITA_PORT,
  CrudEscritaPort,
} from '../common/crud/application/ports/crud-escrita.port';
import {
  CRUD_PERMISSOES_PORT,
  CrudPermissoesPort,
} from '../common/crud/application/ports/crud-permissoes.port';
import {
  CRUD_REGISTRO_LEITURA_PORT,
  CrudRegistroLeituraPort,
} from '../common/crud/application/ports/crud-registro-leitura.port';
import {
  CRUD_LISTA_LEITURA_PORT,
  CrudListaLeituraPort,
} from '../common/crud/application/ports/crud-lista-leitura.port';
import {
  MASCARA_CRUD_PORT,
  MascaraCrudPort,
} from '../common/crud/application/ports/mascara-crud.port';
import { TypeOrmCrudRegistroLeituraAdapter } from '../common/crud/infrastructure/adapters/typeorm-crud-registro-leitura.adapter';
import { TypeOrmCrudListaLeituraAdapter } from '../common/crud/infrastructure/adapters/typeorm-crud-lista-leitura.adapter';
import { TransactionRunner } from '../common/crud/transaction-runner';
import { userCrudConfig } from './user.config';
import { TypeOrmAtivacaoUsuarioAdapter } from './infrastructure/adapters/typeorm-ativacao-usuario.adapter';
import {
  CreateManagedUserDto,
  UpdateManagedUserDto,
} from './dto/managed-user.dto';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Perfil]),
    forwardRef(() => AuthModule),
  ],
  controllers: [UsersController],
  providers: [
    UsersService,
    {
      provide: CRUD_ESCRITA_PORT,
      useExisting: UsersService,
    },
    {
      provide: ExecutarEscritaCrud,
      useFactory: (
        escrita: CrudEscritaPort<
          User,
          CreateManagedUserDto,
          UpdateManagedUserDto
        >,
      ) => new ExecutarEscritaCrud(escrita),
      inject: [CRUD_ESCRITA_PORT],
    },
    {
      provide: ConsultarCrud,
      useFactory: (
        registro: CrudRegistroLeituraPort<User>,
        lista: CrudListaLeituraPort<User>,
        permissoes: CrudPermissoesPort,
        mascara: MascaraCrudPort<User>,
      ) =>
        new ConsultarCrud(registro, lista, permissoes, mascara, userCrudConfig),
      inject: [
        CRUD_REGISTRO_LEITURA_PORT,
        CRUD_LISTA_LEITURA_PORT,
        CRUD_PERMISSOES_PORT,
        MASCARA_CRUD_PORT,
      ],
    },
    {
      provide: CRUD_REGISTRO_LEITURA_PORT,
      useFactory: (runner: TransactionRunner) =>
        new TypeOrmCrudRegistroLeituraAdapter(
          runner,
          User,
          userCrudConfig.relations,
        ),
      inject: [TransactionRunner],
    },
    {
      provide: CRUD_LISTA_LEITURA_PORT,
      useFactory: (runner: TransactionRunner) =>
        new TypeOrmCrudListaLeituraAdapter(
          runner,
          User,
          userCrudConfig.relations,
        ),
      inject: [TransactionRunner],
    },
    {
      provide: ATIVACAO_USUARIO_PORT,
      useClass: TypeOrmAtivacaoUsuarioAdapter,
    },
    {
      provide: AtivarUsuario,
      useFactory: (ativacao: AtivacaoUsuarioPort) =>
        new AtivarUsuario(ativacao),
      inject: [ATIVACAO_USUARIO_PORT],
    },
  ],
  exports: [UsersService],
})
export class UsersModule {}
