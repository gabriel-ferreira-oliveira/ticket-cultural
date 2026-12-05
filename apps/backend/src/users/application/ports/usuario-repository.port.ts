import { Usuario } from '../../domain/entities/usuario.domain';

export interface UsuarioRepositoryPort {
  emailExiste(email: string): Promise<boolean>;
  cpfExiste(cpf: string): Promise<boolean>;
  telefoneExiste(telefone: string): Promise<boolean>;
  salvar(usuario: Usuario, senhaHash: string): Promise<Usuario>;
}

export const USUARIO_REPOSITORY_PORT = Symbol('USUARIO_REPOSITORY_PORT');
