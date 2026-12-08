import { HttpStatus } from '@nestjs/common';
import type { Repository } from 'typeorm';
import { BusinessException } from '../../../common/exceptions/business.exception';
import type { DependentesService } from '../../../espectadores/dependentes.service';
import type { DependenteEntity } from '../../../espectadores/entities/dependente.entity';
import type { EspectadorEntity } from '../../../espectadores/entities/espectador.entity';
import type { TipoDeficienciaEntity } from '../../../espectadores/entities/tipo-deficiencia.entity';
import type { EspectadoresService } from '../../../espectadores/espectadores.service';
import { EspectadorIngressoAdapter } from './espectador-ingresso.adapter';

function criarQueryBuilder(resultado: { many?: unknown[]; one?: unknown }) {
  return {
    innerJoinAndSelect: jest.fn().mockReturnThis(),
    addSelect: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    getMany: jest.fn().mockResolvedValue(resultado.many ?? []),
    getOne: jest.fn().mockResolvedValue(resultado.one ?? null),
  };
}

describe('EspectadorIngressoAdapter', () => {
  const criarCenario = (opcoes?: {
    tipos?: Array<{ id: number; descricao: string }>;
    espectadoresMany?: EspectadorEntity[];
    espectadorOne?: EspectadorEntity | null;
    dependentesMany?: DependenteEntity[];
  }) => {
    const espectadoresQb = criarQueryBuilder({
      many: opcoes?.espectadoresMany ?? [],
      one: opcoes?.espectadorOne ?? null,
    });
    const dependentesQb = criarQueryBuilder({
      many: opcoes?.dependentesMany ?? [],
    });

    const espectadoresRepo = {
      createQueryBuilder: jest.fn().mockReturnValue(espectadoresQb),
    } as unknown as Repository<EspectadorEntity>;
    const dependentesRepo = {
      createQueryBuilder: jest.fn().mockReturnValue(dependentesQb),
    } as unknown as Repository<DependenteEntity>;
    const tiposRepo = {
      find: jest
        .fn()
        .mockResolvedValue(
          opcoes?.tipos ?? [{ id: 3, descricao: 'Física' }],
        ),
    } as unknown as Repository<TipoDeficienciaEntity>;

    const espectadoresService = {
      create: jest.fn().mockResolvedValue({ id: 10 }),
    } as unknown as EspectadoresService;
    const dependentesService = {
      criar: jest.fn().mockResolvedValue({
        id: 25,
        nomeCompleto: 'João Souza',
        dataNascimento: '2016-03-10',
        grauParentesco: 'Filho',
      }),
    } as unknown as DependentesService;

    const adapter = new EspectadorIngressoAdapter(
      espectadoresRepo,
      dependentesRepo,
      tiposRepo,
      espectadoresService,
      dependentesService,
    );

    return {
      adapter,
      espectadoresQb,
      dependentesQb,
      tiposRepo,
      espectadoresService,
      dependentesService,
    };
  };

  const espectadorBase = {
    id: 10,
    email: 'maria@exemplo.com',
    idTipoDeficiencia: 3,
    deletedAt: null,
    pessoa: {
      nome: 'Maria Souza',
      cpf: '52998224725',
      dataNascimento: '1990-05-10',
    },
  } as unknown as EspectadorEntity;

  it('busca espectadores por CPF ou nome e mapeia necessidade e dependentes', async () => {
    const dependente = {
      id: 21,
      nomeCompleto: 'João Souza',
      dataNascimento: '2016-03-10',
      grauParentesco: 'Filho',
      possuiDeficiencia: true,
      tipoDeficienciaId: 3,
    } as unknown as DependenteEntity;

    const { adapter, espectadoresQb } = criarCenario({
      espectadoresMany: [espectadorBase],
      dependentesMany: [dependente],
    });

    const resultado = await adapter.buscarPorCpfOuNome('529.982.247-25');

    expect(espectadoresQb.andWhere).toHaveBeenCalledWith(
      expect.stringContaining('regexp_replace'),
      { busca: '%529.982.247-25%', cpf: '52998224725' },
    );
    expect(resultado).toHaveLength(1);
    expect(resultado[0]).toMatchObject({
      id: 10,
      nome: 'Maria Souza',
      cpf: '52998224725',
      ativo: true,
      necessidade: 'FISICA',
      dependentes: [
        expect.objectContaining({
          id: 21,
          nome: 'João Souza',
          necessidade: 'FISICA',
        }),
      ],
    });
  });

  it('retorna null quando buscarPorId não encontra o espectador', async () => {
    const { adapter } = criarCenario({ espectadorOne: null });

    await expect(adapter.buscarPorId(999)).resolves.toBeNull();
  });

  it('rejeita cadastro rápido sem e-mail preenchido', async () => {
    const { adapter, espectadoresService } = criarCenario();

    await expect(
      adapter.criarRapido({
        nome: 'Maria Souza',
        cpf: '52998224725',
        dataNascimento: new Date('1990-05-10T00:00:00.000Z'),
        telefone: '62999990000',
        email: '   ',
        cep: '75020010',
        endereco: 'Rua A',
        bairro: 'Centro',
        sexo: null,
        necessidade: null,
      }),
    ).rejects.toThrow(BusinessException);

    expect(espectadoresService.create).not.toHaveBeenCalled();
  });

  it('mapeia necessidade CADEIRANTE para Física no cadastro rápido quando catálogo só possui Física', async () => {
    const { adapter, espectadoresService } = criarCenario({
      tipos: [{ id: 3, descricao: 'Física' }],
      espectadorOne: espectadorBase,
    });

    const resumo = await adapter.criarRapido({
      nome: 'Maria Souza',
      cpf: '52998224725',
      dataNascimento: new Date('1990-05-10T00:00:00.000Z'),
      telefone: '62999990000',
      email: ' maria@exemplo.com ',
      cep: '75020010',
      endereco: 'Rua A',
      bairro: 'Centro',
      sexo: null,
      necessidade: 'CADEIRANTE',
    });

    expect(espectadoresService.create).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'maria@exemplo.com',
        dataNascimento: '1990-05-10',
        possuiDeficiencia: true,
        tipoDeficienciaId: 3,
      }),
      null,
    );
    expect(resumo.id).toBe(10);
    expect(resumo.necessidade).toBe('FISICA');
  });

  it('lança BusinessException 422 quando tipo Física não existe no catálogo', async () => {
    const { adapter } = criarCenario({
      tipos: [{ id: 1, descricao: 'Auditiva' }],
    });

    await expect(
      adapter.adicionarDependente(10, {
        nome: 'João Souza',
        dataNascimento: new Date('2016-03-10T00:00:00.000Z'),
        grauParentesco: 'Filho',
        necessidade: 'FISICA',
      }),
    ).rejects.toMatchObject({
      status: HttpStatus.UNPROCESSABLE_ENTITY,
    });
  });

  it('adiciona dependente via DependentesService e devolve resumo mapeado', async () => {
    const { adapter, dependentesService } = criarCenario({
      tipos: [{ id: 3, descricao: 'Física' }],
    });

    const dependente = await adapter.adicionarDependente(10, {
      nome: 'João Souza',
      dataNascimento: new Date('2016-03-10T00:00:00.000Z'),
      grauParentesco: 'Filho',
      necessidade: 'OBESIDADE',
    });

    expect(dependentesService.criar).toHaveBeenCalledWith(
      10,
      {
        nomeCompleto: 'João Souza',
        dataNascimento: '2016-03-10',
        grauParentesco: 'Filho',
        possuiDeficiencia: true,
        tipoDeficienciaId: 3,
      },
      null,
    );
    expect(dependente).toEqual({
      id: 25,
      nome: 'João Souza',
      dataNascimento: new Date('2016-03-10'),
      grauParentesco: 'Filho',
      necessidade: 'FISICA',
    });
  });
});

