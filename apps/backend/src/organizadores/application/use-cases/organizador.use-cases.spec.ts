import { OrganizadorRepositorioPort } from '../ports/organizador-repositorio.port';
import {
  CreateOrganizadorDto,
  UpdateOrganizadorDto,
} from '../../dto/organizador.dto';
import { Organizador } from '../../organizador.entity';
import { OrganizadorCampoDuplicadoError } from '../../domain/errors/organizador-campo-duplicado.error';
import { CriarOrganizadorUseCase } from './criar-organizador.use-case';
import { EditarOrganizadorUseCase } from './editar-organizador.use-case';
import { ReativarOrganizadorUseCase } from './reativar-organizador.use-case';

describe('Use cases de organizador', () => {
  const criarOrganizador = () => {
    const organizador = Object.assign(new Organizador(), {
      id: 'organizador-id',
      version: 1,
      deletedAt: null,
      nome: 'Secretaria de Cultura',
      sigla: 'SECULT',
      contato: '(62) 99999-9999',
      email: 'contato@secult.gov.br',
      ativo: true,
    });
    const repositorio: OrganizadorRepositorioPort = {
      existeCampoUnico: jest.fn().mockResolvedValue(false),
      criar: jest.fn().mockResolvedValue(organizador),
      buscarPorId: jest.fn().mockResolvedValue(organizador),
      editar: jest.fn().mockResolvedValue(organizador),
      excluir: jest.fn().mockResolvedValue(true),
      reativar: jest.fn().mockResolvedValue(organizador),
      listarAtivos: jest.fn().mockResolvedValue([organizador]),
      listarDesativados: jest.fn().mockResolvedValue([]),
      estaAtivo: jest.fn().mockResolvedValue(true),
    };
    return { organizador, repositorio };
  };

  it('rejeita nome duplicado com erro de negócio antes de persistir', async () => {
    const { repositorio } = criarOrganizador();
    jest
      .mocked(repositorio.existeCampoUnico)
      .mockImplementation(async (campo) => campo === 'nome');
    const input = Object.assign(new CreateOrganizadorDto(), {
      nome: 'Secretaria de Cultura',
      sigla: 'SECULT',
      contato: '(62) 99999-9999',
      email: 'contato@secult.gov.br',
    });

    const resultado = new CriarOrganizadorUseCase(repositorio).executar(
      input,
      null,
    );
    await expect(resultado).rejects.toBeInstanceOf(
      OrganizadorCampoDuplicadoError,
    );
    await expect(resultado).rejects.toMatchObject({
      message: 'Já existe um organizador com este nome',
      code: 'ORGANIZADOR_NOME_EXISTS',
    });
    expect(repositorio.criar).not.toHaveBeenCalled();
  });

  it('não envia a versão de controle como dado de atualização', async () => {
    const { organizador, repositorio } = criarOrganizador();
    const input = Object.assign(new UpdateOrganizadorDto(), {
      version: 1,
      nome: 'Secretaria Estadual de Cultura',
    });

    await new EditarOrganizadorUseCase(repositorio).executar(
      organizador.id,
      input,
      null,
    );

    expect(repositorio.editar).toHaveBeenCalledWith(
      organizador.id,
      1,
      { nome: 'Secretaria Estadual de Cultura' },
      null,
    );
  });

  it('busca também organizadores excluídos ao reativar', async () => {
    const { organizador, repositorio } = criarOrganizador();
    const excluido = Object.assign(new Organizador(), organizador, {
      ativo: false,
      deletedAt: new Date(),
    });
    jest.mocked(repositorio.buscarPorId).mockResolvedValue(excluido);

    await new ReativarOrganizadorUseCase(repositorio).executar(
      organizador.id,
      organizador.version,
      null,
    );

    expect(repositorio.buscarPorId).toHaveBeenCalledWith(organizador.id, true);
    expect(repositorio.reativar).toHaveBeenCalledWith(
      organizador.id,
      organizador.version,
      null,
    );
  });
});
