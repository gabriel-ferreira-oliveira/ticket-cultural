import { TransactionRunner } from '../common/crud/transaction-runner';
import { PermissionsService } from '../auth/permissions/permissions.service';
import { DependentesService } from './dependentes.service';

describe('DependentesService', () => {
  const dados = {
    nomeCompleto: 'Maria',
    dataNascimento: '2020-01-01',
    grauParentesco: 'Filha',
    possuiDeficiencia: true,
  };
  const ator = { id: 1, email: 'ator@example.com', nome: 'Ator' };

  function preparar(quantidade: number, roles = new Set<string>()) {
    const dependentes = {
      count: jest.fn().mockResolvedValue(quantidade),
      existsBy: jest.fn().mockResolvedValue(true),
      create: (valor: object) => valor,
      save: jest
        .fn()
        .mockImplementation(async (valor: object) => ({
          id: 'd1',
          version: 1,
          ...valor,
        })),
    };
    const manager = {
      findOne: jest.fn().mockResolvedValue({ id: 't1' }),
      getRepository: () => dependentes,
    };
    const runner = {
      runInTransaction: async (fn: (m: unknown) => Promise<unknown>) =>
        fn(manager),
    } as unknown as TransactionRunner;
    const permissoes = {
      getEffectiveRoles: jest.fn().mockResolvedValue(roles),
    } as unknown as PermissionsService;
    return {
      service: new DependentesService(runner, permissoes),
      dependentes,
      manager,
    };
  }

  it('cadastra dependente de titular ativo sem retornar dados sensíveis ao funcionário', async () => {
    const { service, dependentes, manager } = preparar(3);
    const resultado = await service.criar('t1', dados, ator);
    expect(resultado).not.toHaveProperty('possuiDeficiencia');
    expect(dependentes.save).toHaveBeenCalledWith(
      expect.objectContaining(dados),
    );
    expect(manager.findOne).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ lock: { mode: 'pessimistic_write' } }),
    );
  });

  it('bloqueia o quinto dependente sem persistir', async () => {
    const { service, dependentes } = preparar(4);
    await expect(service.criar('t1', dados, ator)).rejects.toMatchObject({
      code: 'DEPENDENTES_LIMITE',
    });
    expect(dependentes.save).not.toHaveBeenCalled();
  });

  it('cadastra dependente sem informar deficiência', async () => {
    const { service, dependentes } = preparar(0);
    await service.criar('t1', { ...dados, possuiDeficiencia: null }, ator);
    expect(dependentes.save).toHaveBeenCalledWith(expect.objectContaining({ possuiDeficiencia: null }));
  });

  it('rejeita nascimento de pessoa adulta', async () => {
    const { service, dependentes } = preparar(0);
    await expect(
      service.criar('t1', { ...dados, dataNascimento: '1990-01-01' }, ator),
    ).rejects.toMatchObject({ code: 'DEPENDENTE_MAIOR_IDADE' });
    expect(dependentes.save).not.toHaveBeenCalled();
  });

  it('não aceita tipo quando não possui deficiência', async () => {
    const { service, dependentes } = preparar(0);
    await expect(
      service.criar(
        't1',
        { ...dados, possuiDeficiencia: false, tipoDeficienciaId: 1 },
        ator,
      ),
    ).rejects.toMatchObject({ code: 'TIPO_DEFICIENCIA_INVALIDO' });
    expect(dependentes.save).not.toHaveBeenCalled();
  });

  it('não permite funcionário alterar informação sensível', async () => {
    const { service, dependentes } = preparar(0);
    await expect(
      service.atualizar(
        't1',
        'd1',
        { version: 1, possuiDeficiencia: false },
        ator,
      ),
    ).rejects.toMatchObject({ code: 'FORBIDDEN_SENSITIVE_FIELD' });
    expect(dependentes.save).not.toHaveBeenCalled();
  });

  it('admin recebe os dados sensíveis permitidos no retorno', async () => {
    const { service } = preparar(0, new Set(['global:dados-sensiveis']));
    const resultado = await service.criar('t1', dados, ator);
    expect(resultado).toHaveProperty('possuiDeficiencia', true);
  });

  it('valida o tipo informado no catálogo e oculta-o para funcionário', async () => {
    const { service, dependentes } = preparar(0);
    const resultado = await service.criar(
      't1',
      { ...dados, tipoDeficienciaId: 1 },
      ator,
    );
    expect(dependentes.existsBy).toHaveBeenCalledWith({ id: 1 });
    expect(resultado).not.toHaveProperty('tipoDeficienciaId');
  });

  it('rejeita tipo ausente do catálogo sem persistir', async () => {
    const { service, dependentes } = preparar(0);
    dependentes.existsBy.mockResolvedValue(false);
    await expect(
      service.criar('t1', { ...dados, tipoDeficienciaId: 999 }, ator),
    ).rejects.toMatchObject({ code: 'TIPO_DEFICIENCIA_INVALIDO' });
    expect(dependentes.save).not.toHaveBeenCalled();
  });
});
