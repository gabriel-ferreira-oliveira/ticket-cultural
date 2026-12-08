import { NotFoundException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { OPERATION_KEY } from '../../../auth/permissions/operation.decorator';
import type {
  EspectadorPort,
  EspectadorResumo,
} from '../../application/ports/espectador.port';
import { EspectadoresIngressoController } from './espectadores-ingresso.controller';

describe('EspectadoresIngressoController', () => {
  let controller: EspectadoresIngressoController;
  let port: jest.Mocked<EspectadorPort>;

  const resumo: EspectadorResumo = {
    id: 1,
    nome: 'Maria Souza',
    cpf: '52998224725',
    dataNascimento: new Date('1990-05-10T00:00:00.000Z'),
    ativo: true,
    necessidade: 'FISICA',
    dependentes: [
      {
        id: 2,
        nome: 'João Souza',
        dataNascimento: new Date('2016-03-10T00:00:00.000Z'),
        grauParentesco: 'Filho',
        necessidade: null,
      },
    ],
  };

  beforeEach(() => {
    port = {
      buscarPorCpfOuNome: jest.fn(),
      buscarPorId: jest.fn(),
      criarRapido: jest.fn(),
      adicionarDependente: jest.fn(),
    };

    controller = new EspectadoresIngressoController(port);
  });

  it('protege todos os endpoints com a permissão ingressos:emitir', () => {
    const reflector = new Reflector();
    const proto = EspectadoresIngressoController.prototype;

    expect(reflector.get(OPERATION_KEY, proto.buscar)).toBe('ingressos:emitir');
    expect(reflector.get(OPERATION_KEY, proto.detalhar)).toBe(
      'ingressos:emitir',
    );
    expect(reflector.get(OPERATION_KEY, proto.criar)).toBe('ingressos:emitir');
    expect(reflector.get(OPERATION_KEY, proto.adicionarDependente)).toBe(
      'ingressos:emitir',
    );
  });

  it('busca espectadores por termo e serializa datas para ISO', async () => {
    port.buscarPorCpfOuNome.mockResolvedValue([resumo]);

    const resultado = await controller.buscar('Maria');

    expect(port.buscarPorCpfOuNome).toHaveBeenCalledWith('Maria');
    expect(resultado).toEqual([
      {
        id: 1,
        nome: 'Maria Souza',
        cpf: '52998224725',
        dataNascimento: '1990-05-10T00:00:00.000Z',
        ativo: true,
        necessidade: 'FISICA',
        dependentes: [
          {
            id: 2,
            nome: 'João Souza',
            dataNascimento: '2016-03-10T00:00:00.000Z',
            grauParentesco: 'Filho',
            necessidade: null,
          },
        ],
      },
    ]);
  });

  it('detalha espectador ou lança NotFoundException quando inexistente', async () => {
    port.buscarPorId.mockResolvedValueOnce(resumo).mockResolvedValueOnce(null);

    const encontrado = await controller.detalhar(1);
    expect(encontrado.id).toBe(1);

    await expect(controller.detalhar(999)).rejects.toThrow(NotFoundException);
  });

  it('cadastra espectador rápido encaminhando usuário autenticado', async () => {
    port.criarRapido.mockResolvedValue(resumo);
    const user = { id: 'u1', email: 'op@teatro.gov', nome: 'Operador' };

    const criado = await controller.criar(
      {
        nome: 'Maria Souza',
        cpf: '52998224725',
        dataNascimento: '1990-05-10',
        telefone: '62999990000',
        email: 'maria@exemplo.com',
        cep: '75020010',
        endereco: 'Rua A',
        bairro: 'Centro',
        necessidade: 'FISICA',
      },
      user as never,
    );

    expect(port.criarRapido).toHaveBeenCalledWith(
      expect.objectContaining({
        nome: 'Maria Souza',
        email: 'maria@exemplo.com',
        necessidade: 'FISICA',
      }),
      user,
    );
    expect(criado.id).toBe(1);
  });

  it('adiciona dependente ao espectador e serializa retorno', async () => {
    port.adicionarDependente.mockResolvedValue(resumo.dependentes[0]);
    const user = { id: 'u1', email: 'op@teatro.gov', nome: 'Operador' };

    const criado = await controller.adicionarDependente(
      1,
      {
        nome: 'João Souza',
        dataNascimento: '2016-03-10',
        grauParentesco: 'Filho',
      },
      user as never,
    );

    expect(port.adicionarDependente).toHaveBeenCalledWith(
      1,
      {
        nome: 'João Souza',
        dataNascimento: new Date('2016-03-10'),
        grauParentesco: 'Filho',
        necessidade: null,
      },
      user,
    );
    expect(criado).toEqual({
      id: 2,
      nome: 'João Souza',
      dataNascimento: '2016-03-10T00:00:00.000Z',
      grauParentesco: 'Filho',
      necessidade: null,
    });
  });
});
