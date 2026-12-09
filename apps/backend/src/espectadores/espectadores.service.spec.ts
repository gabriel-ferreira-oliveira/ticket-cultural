import { CrudDeps } from '../common/crud/crud.service';
import { ViaCepService } from '../common/cep/viacep.service';
import { DependentesService } from './dependentes.service';
import { EspectadoresService } from './espectadores.service';

describe('EspectadoresService', () => {
  const entrada = {
    nome: 'Ana',
    cpf: '529.982.247-25',
    email: 'ANA@example.com',
    dataNascimento: '1990-01-01',
    telefone: '(62) 99999-9999',
    cep: '01001-000',
    possuiDeficiencia: false,
  };

  function preparar(duplicado: boolean) {
    const query = {
      where: jest.fn(),
      andWhere: jest.fn(),
      withDeleted: jest.fn(),
      getCount: jest.fn(),
    };
    query.where.mockReturnValue(query);
    query.andWhere.mockReturnValue(query);
    query.withDeleted.mockReturnValue(query);
    query.getCount.mockResolvedValue(duplicado ? 1 : 0);
    const salvarPessoa = jest
      .fn()
      .mockImplementation(async (pessoa: object) => ({ ...pessoa, id: 3 }));
    const pessoa = {
      id: 3,
      nome: 'Ana',
      cpf: '52998224725',
      email: 'ana@example.com',
      cep: '74000000',
      endereco: 'Rua A',
      bairro: 'Centro',
    };
    const repo = {
      createQueryBuilder: () => query,
      create: (dados: object) => dados,
      save: salvarPessoa,
      findOneByOrFail: jest.fn().mockResolvedValue(pessoa),
    };
    const manager = {
      getRepository: () => repo,
      create: (_entity: unknown, dados: object) => dados,
      save: jest.fn().mockResolvedValue({ id: 'spectator-id' }),
      findOne: jest
        .fn()
        .mockResolvedValue({ id: 'spectator-id', email: 'ana@example.com' }),
      update: jest.fn().mockResolvedValue({ affected: 1 }),
    };
    const deps = {
      runner: {
        runInTransaction: async (fn: (manager: unknown) => Promise<void>) =>
          fn(manager),
      },
      permissions: { getEffectiveRoles: async () => new Set<string>() },
      mask: { apply: (value: unknown) => value },
    } as unknown as CrudDeps;
    const consultar = jest
      .fn()
      .mockResolvedValue({ endereco: 'Praça da Sé', bairro: 'Sé' });
    const cep = { consultar } as unknown as ViaCepService;
    const criarNaTransacao = jest.fn().mockResolvedValue({});
    return {
      service: new EspectadoresService(deps, cep, {
        criarNaTransacao,
      } as unknown as DependentesService),
      criarNaTransacao,
      salvarPessoa,
      consultar,
      manager,
      query,
    };
  }

  it('normaliza dados e usa o ViaCEP antes de persistir pessoa e espectador', async () => {
    const { service, salvarPessoa, consultar, manager } = preparar(false);
    await service.create({ ...entrada }, null);
    expect(consultar).toHaveBeenCalledWith('01001000');
    expect(salvarPessoa).toHaveBeenCalledWith(
      expect.objectContaining({
        cpf: '52998224725',
        endereco: 'Praça da Sé',
        bairro: 'Sé',
      }),
    );
    expect(manager.save).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ email: 'ana@example.com', idPessoa: 3 }),
    );
  });

  it('rejeita um tipo de deficiência quando a resposta é não', async () => {
    const { service, salvarPessoa } = preparar(false);
    await expect(service.create({ ...entrada, tipoDeficienciaId: 1 }, null)).rejects.toMatchObject({ code: 'TIPO_DEFICIENCIA_INVALIDO' });
    expect(salvarPessoa).not.toHaveBeenCalled();
  });

  it('cadastra espectador sem informar deficiência', async () => {
    const { service, manager } = preparar(false);
    await service.create({ ...entrada, possuiDeficiencia: null }, null);
    expect(manager.save).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ possuiDeficiencia: null }));
  });

  it('impede alteração de dados sensíveis sem autorização', async () => {
    const { service, manager } = preparar(false);
    manager.findOne.mockResolvedValue({ id: 'spectator-id', idPessoa: 3, version: 2, deletedAt: null });
    await expect(service.update('spectator-id', { version: 2, possuiDeficiencia: true }, null)).rejects.toMatchObject({ code: 'FORBIDDEN_SENSITIVE_FIELD' });
    expect(manager.update).not.toHaveBeenCalled();
  });

  it('usa o mesmo gerenciador transacional para criar dependente com o titular', async () => {
    const { service, manager, criarNaTransacao } = preparar(false);
    const dependente = {
      nomeCompleto: 'Maria',
      dataNascimento: '2020-01-01',
      grauParentesco: 'Filha',
      possuiDeficiencia: false,
    };
    await service.create({ ...entrada, dependentes: [dependente] }, null);
    expect(criarNaTransacao).toHaveBeenCalledWith(
      manager,
      'spectator-id',
      dependente,
      false,
    );
  });

  it('bloqueia CPF duplicado antes de consultar CEP ou gravar', async () => {
    const { service, salvarPessoa, consultar } = preparar(true);
    await expect(service.create({ ...entrada }, null)).rejects.toMatchObject({
      code: 'CPF_DUPLICADO',
    });
    expect(consultar).not.toHaveBeenCalled();
    expect(salvarPessoa).not.toHaveBeenCalled();
  });

  it('não grava pessoa quando o ViaCEP falha', async () => {
    const { service, salvarPessoa, consultar } = preparar(false);
    consultar.mockRejectedValue(new Error('CEP indisponível'));
    await expect(service.create({ ...entrada }, null)).rejects.toThrow(
      'CEP indisponível',
    );
    expect(salvarPessoa).not.toHaveBeenCalled();
  });

  it('bloqueia e-mail duplicado sem gravar', async () => {
    const { service, query, salvarPessoa } = preparar(false);
    query.getCount.mockResolvedValueOnce(0).mockResolvedValueOnce(1);
    await expect(service.create({ ...entrada }, null)).rejects.toMatchObject({
      code: 'EMAIL_DUPLICADO',
    });
    expect(salvarPessoa).not.toHaveBeenCalled();
  });

  it('preenche endereço e bairro na edição quando o CEP muda', async () => {
    const { service, manager, consultar, salvarPessoa } = preparar(false);
    manager.findOne.mockResolvedValue({
      id: 'spectator-id',
      idPessoa: 3,
      version: 2,
      deletedAt: null,
    });
    await service.update(
      'spectator-id',
      { version: 2, cep: '01001-000' },
      null,
    );
    expect(consultar).toHaveBeenCalledWith('01001000');
    expect(salvarPessoa).toHaveBeenCalledWith(
      expect.objectContaining({ endereco: 'Praça da Sé', bairro: 'Sé' }),
    );
  });

  it('não permite alteração de CPF sem permissão administrativa', async () => {
    const { service, manager, salvarPessoa } = preparar(false);
    manager.findOne.mockResolvedValue({
      id: 'spectator-id',
      idPessoa: 3,
      version: 2,
      deletedAt: null,
    });
    await expect(
      service.update('spectator-id', { version: 2, cpf: '11144477735' }, null),
    ).rejects.toMatchObject({ code: 'CPF_RESTRITO' });
    expect(salvarPessoa).not.toHaveBeenCalled();
  });

  it('retorna dependentes agrupados por espectador na listagem em lote único', async () => {
    const espectadorQb = {
      innerJoinAndSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getManyAndCount: jest.fn().mockResolvedValue([
        [
          {
            id: 10,
            email: 'maria@example.com',
            version: 1,
            pessoa: {
              nome: 'Maria Silva',
              cpf: '52998224725',
              telefone: '(62) 99999-1111',
              dataNascimento: '1988-05-12',
              bairro: 'Setor Bueno',
            },
          },
          {
            id: 20,
            email: 'joao@example.com',
            version: 1,
            pessoa: {
              nome: 'João Souza',
              cpf: '11144477735',
              telefone: '(62) 98888-2222',
              dataNascimento: '1992-03-01',
              bairro: 'Centro',
            },
          },
        ],
        2,
      ]),
    };

    const dependenteQb = {
      select: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue([
        {
          id: 101,
          espectadorId: 10,
          nomeCompleto: 'Lucas Silva',
          grauParentesco: 'Filho',
          dataNascimento: '2016-04-10',
        },
      ]),
    };

    const getRepository = jest.fn().mockImplementation((entity: { name?: string }) => ({
      createQueryBuilder: () =>
        entity?.name === 'DependenteEntity' ? dependenteQb : espectadorQb,
    }));

    const deps = {
      runner: {
        getManager: () => ({ getRepository }),
        runInTransaction: jest.fn(),
      },
      permissions: { getEffectiveRoles: async () => new Set<string>() },
      mask: { apply: (value: unknown) => value },
    } as unknown as CrudDeps;

    const service = new EspectadoresService(
      deps,
      { consultar: jest.fn() } as unknown as ViaCepService,
      { criarNaTransacao: jest.fn() } as unknown as DependentesService,
    );

    const resultado = await service.listar(1, 10);

    expect(dependenteQb.where).toHaveBeenCalledWith(
      'dependente.espectadorId IN (:...ids)',
      { ids: [10, 20] },
    );
    expect(resultado.dados[0]).toMatchObject({
      id: 10,
      bairro: 'Setor Bueno',
      dependentes: [
        {
          id: 101,
          nomeCompleto: 'Lucas Silva',
          grauParentesco: 'Filho',
          dataNascimento: '2016-04-10',
        },
      ],
    });
    expect(resultado.dados[1].dependentes).toEqual([]);
  });
});
