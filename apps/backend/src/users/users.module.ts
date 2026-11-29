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
import { TypeOrmAtivacaoUsuarioAdapter } from './infrastructure/adapters/typeorm-ativacao-usuario.adapter';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Perfil]),
    forwardRef(() => AuthModule),
  ],
  controllers: [UsersController],
  providers: [
    UsersService,
    {
      provide: ExecutarEscritaCrud,
      useFactory: (service: UsersService) => new ExecutarEscritaCrud(service),
      inject: [UsersService],
    },
    {
      provide: ConsultarCrud,
      useFactory: (service: UsersService) => new ConsultarCrud(service),
      inject: [UsersService],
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
