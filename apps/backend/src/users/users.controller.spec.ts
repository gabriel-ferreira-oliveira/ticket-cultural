import { HttpStatus } from '@nestjs/common';
import { BusinessException } from '../common/exceptions/business.exception';
import {
  MENSAGEM_RECUPERACAO_ADMINISTRATIVA,
  SolicitarRecuperacaoSenhaAdministrativa,
} from '../auth/application/use-cases/solicitar-recuperacao-senha-administrativa.use-case';
import { AuthenticatedUser } from '../common/crud/crud.types';
import { ConsultarCrud } from '../common/crud/application/use-cases/consultar-crud.use-case';
import { ExecutarEscritaCrud } from '../common/crud/application/use-cases/executar-escrita-crud.use-case';
import { AtivarUsuario } from './application/use-cases/ativar-usuario.use-case';
import { UsuarioAtivado } from './domain/usuario-ativado';
import {
  CreateManagedUserDto,
  UpdateManagedUserDto,
} from './dto/managed-user.dto';
import { User } from './entities/user.entity';
import { UsersController } from './users.controller';

describe('UsersController', () => {
  const userId = '22222222-2222-2222-2222-222222222222';
  const actor: AuthenticatedUser = {
    id: '11111111-1111-1111-1111-111111111111',
    email: 'admin@ueg.br',
    nome: 'Admin',
  };
  const ativado: UsuarioAtivado = {
    id: userId,
    email: 'usuario@ueg.br',
    nome: 'Usuario',
    ativo: true,
    version: 2,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-02T00:00:00.000Z'),
    deletedAt: null,
    ultimoUsuarioId: actor.id,
  };

  let executarEscritaCrudMock: {
    create: jest.Mock;
    update: jest.Mock;
    remove: jest.Mock;
  };
  let consultarCrudMock: {
    findAll: jest.Mock;
    findOne: jest.Mock;
    getMeta: jest.Mock;
    getFilterMeta: jest.Mock;
    getFormMeta: jest.Mock;
  };
  let ativarUsuarioMock: { executar: jest.Mock };
  let solicitarRecuperacaoMock: { executar: jest.Mock };
  let controller: UsersController;

  beforeEach(() => {
    executarEscritaCrudMock = {
      create: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
    };
    consultarCrudMock = {
      findAll: jest.fn(),
      findOne: jest.fn(),
      getMeta: jest.fn(),
      getFilterMeta: jest.fn(),
      getFormMeta: jest.fn(),
    };
    ativarUsuarioMock = {
      executar: jest.fn().mockResolvedValue(ativado),
    };
    solicitarRecuperacaoMock = {
      executar: jest.fn().mockResolvedValue({
        message: MENSAGEM_RECUPERACAO_ADMINISTRATIVA,
      }),
    };

    controller = new UsersController(
      executarEscritaCrudMock as unknown as ExecutarEscritaCrud<
        User,
        CreateManagedUserDto,
        UpdateManagedUserDto
      >,
      consultarCrudMock as unknown as ConsultarCrud<User>,
      ativarUsuarioMock as unknown as AtivarUsuario,
      solicitarRecuperacaoMock as unknown as SolicitarRecuperacaoSenhaAdministrativa,
    );
  });

  it('delega a ativação ao caso de uso com o id do ator', async () => {
    await expect(controller.activate(userId, actor)).resolves.toBe(ativado);
    expect(ativarUsuarioMock.executar).toHaveBeenCalledWith(userId, actor.id);
  });

  it('propaga erros do caso de uso de ativação sem alteração', async () => {
    const erro = new BusinessException(
      'Usuário não encontrado',
      'USER_NOT_FOUND',
      HttpStatus.NOT_FOUND,
    );
    ativarUsuarioMock.executar.mockRejectedValue(erro);

    await expect(controller.activate(userId, actor)).rejects.toBe(erro);
  });

  it('delega o reset administrativo ao caso de uso e retorna a mensagem', async () => {
    await expect(controller.resetPassword(userId)).resolves.toEqual({
      message: MENSAGEM_RECUPERACAO_ADMINISTRATIVA,
    });
    expect(solicitarRecuperacaoMock.executar).toHaveBeenCalledWith(userId);
  });

  it('propaga erros do caso de uso sem alteração', async () => {
    const erro = new BusinessException(
      'Não foi possível enviar o e-mail de recuperação',
      'EMAIL_SEND_FAILED',
      HttpStatus.SERVICE_UNAVAILABLE,
    );
    solicitarRecuperacaoMock.executar.mockRejectedValue(erro);

    await expect(controller.resetPassword(userId)).rejects.toBe(erro);
  });
});
