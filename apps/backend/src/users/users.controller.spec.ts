import { HttpStatus } from '@nestjs/common';
import { BusinessException } from '../common/exceptions/business.exception';
import type { AuthenticatedUser } from '../common/crud/crud.types';
import { UsersController } from './users.controller';
import type { CadastrarUsuarioUseCase } from './application/use-cases/cadastrar-usuario.use-case';
import type { ConsultarUsuariosUseCase } from './application/use-cases/consultar-usuarios.use-case';
import type { AtualizarUsuarioUseCase } from './application/use-cases/atualizar-usuario.use-case';
import type { AlterarStatusUsuarioUseCase } from './application/use-cases/alterar-status-usuario.use-case';
import type { RedefinirSenhaAdministrativa } from './application/use-cases/redefinir-senha-administrativa.use-case';

describe('UsersController', () => {
  const actor: AuthenticatedUser = {
    id: 7,
    email: 'admin@exemplo.com',
    nome: 'Admin',
  };
  const usuario = {
    id: 42,
    nomeCompleto: 'Ana da Silva',
    email: 'ana@exemplo.com',
    cpf: '52998224725',
    dataNascimento: '1990-04-12',
    telefone: '62999991234',
    cep: '74000000',
    endereco: 'Rua das Flores, 123',
    bairro: 'Centro',
    perfil: 1 as const,
    ativo: true,
    senhaTrocada: true,
  };

  const cadastrar = { executar: jest.fn() };
  const consultar = {
    listar: jest.fn(),
    buscar: jest.fn(),
  };
  const atualizar = { executar: jest.fn() };
  const status = {
    ativar: jest.fn(),
    desativar: jest.fn(),
  };
  const redefinirSenha = { executar: jest.fn() };
  let controller: UsersController;

  beforeEach(() => {
    jest.clearAllMocks();
    controller = new UsersController(
      cadastrar as unknown as CadastrarUsuarioUseCase,
      consultar as unknown as ConsultarUsuariosUseCase,
      atualizar as unknown as AtualizarUsuarioUseCase,
      status as unknown as AlterarStatusUsuarioUseCase,
      redefinirSenha as unknown as RedefinirSenhaAdministrativa,
    );
  });

  it('usa o caso de uso novo no cadastro e envia o ator numérico', async () => {
    cadastrar.executar.mockResolvedValue({ id: 42 });
    const dto = {
      nomeCompleto: usuario.nomeCompleto,
      email: usuario.email,
      cpf: usuario.cpf,
      dataNascimento: usuario.dataNascimento,
      telefone: usuario.telefone,
      cep: usuario.cep,
      endereco: usuario.endereco,
      bairro: usuario.bairro,
      senha: 'SenhaForte@123',
      perfil: 1 as const,
    };

    await expect(controller.cadastrar(dto, actor)).resolves.toEqual({ id: 42 });
    expect(cadastrar.executar).toHaveBeenCalledWith(
      { ...dto, dataNascimento: new Date(dto.dataNascimento) },
      actor.id,
    );
  });

  it('lista usuários com paginação e filtro tipados', async () => {
    consultar.listar.mockResolvedValue({ dados: [usuario], total: 1 });
    await controller.listar('2', '10', 'ana', 'true', actor);
    expect(consultar.listar).toHaveBeenCalledWith(
      {
        pagina: 2,
        limite: 10,
        busca: 'ana',
        ativo: true,
      },
      actor.id,
    );
  });

  it('consulta e atualiza usuário por ID numérico', async () => {
    consultar.buscar.mockResolvedValue(usuario);
    atualizar.executar.mockResolvedValue(usuario);
    await expect(controller.buscar(42, actor)).resolves.toEqual(usuario);
    await expect(
      controller.atualizar(42, { nomeCompleto: 'Ana Silva' }, actor),
    ).resolves.toEqual(usuario);
    expect(atualizar.executar).toHaveBeenCalledWith(42, actor.id, {
      nomeCompleto: 'Ana Silva',
    });
  });

  it('desativa e reativa por IDs numéricos', async () => {
    status.desativar.mockResolvedValue(undefined);
    status.ativar.mockResolvedValue(usuario);
    await expect(controller.desativar(42, actor)).resolves.toBeUndefined();
    await expect(controller.ativar(42, actor)).resolves.toEqual(usuario);
    expect(status.desativar).toHaveBeenCalledWith(42, actor.id);
    expect(status.ativar).toHaveBeenCalledWith(42, actor.id);
  });

  it('define a senha temporária com o ator autenticado', async () => {
    redefinirSenha.executar.mockResolvedValue({
      message: 'Senha temporária definida com sucesso.',
    });
    const dto = {
      novaSenha: 'Temporaria@123',
      confirmarNovaSenha: 'Temporaria@123',
    };

    await expect(controller.resetPassword(42, dto, actor)).resolves.toEqual({
      message: 'Senha temporária definida com sucesso.',
    });
    expect(redefinirSenha.executar).toHaveBeenCalledWith(
      42,
      dto.novaSenha,
      dto.confirmarNovaSenha,
      actor.id,
    );
  });

  it('mapeia usuário inexistente para 404', async () => {
    consultar.buscar.mockRejectedValue(
      new BusinessException(
        'Usuário não encontrado',
        'USUARIO_NAO_ENCONTRADO',
        HttpStatus.NOT_FOUND,
      ),
    );
    await expect(controller.buscar(999, actor)).rejects.toMatchObject({
      status: HttpStatus.NOT_FOUND,
    });
  });
});
