import { Injectable } from '@nestjs/common';
import { CadastroUsuarioPort } from '../../application/ports/cadastro-usuario.port';
import { NovoUsuario, UsuarioCadastrado } from '../../domain/usuario-cadastro';
import { UsersService } from '../../../users/users.service';

@Injectable()
export class TypeOrmCadastroUsuarioAdapter implements CadastroUsuarioPort {
  constructor(private readonly usersService: UsersService) {}

  registrar(dados: NovoUsuario): Promise<UsuarioCadastrado> {
    return this.usersService.registerSelf(dados);
  }
}
