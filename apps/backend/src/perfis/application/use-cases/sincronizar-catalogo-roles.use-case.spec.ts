import { ResultadoSincronizacaoRoles } from '../../domain/resultado-sincronizacao-roles';
import { SincronizarCatalogoRoles } from './sincronizar-catalogo-roles.use-case';

describe('SincronizarCatalogoRoles', () => {
  let useCase: SincronizarCatalogoRoles;
  let sincronizacao: {
    sincronizar: jest.Mock;
  };

  const resultado: ResultadoSincronizacaoRoles = {
    addedActions: 2,
    removedActions: 1,
    totalActiveActions: 10,
  };

  beforeEach(() => {
    sincronizacao = {
      sincronizar: jest.fn(),
    };
    useCase = new SincronizarCatalogoRoles(sincronizacao);
  });

  it('delega a sincronização à porta', async () => {
    sincronizacao.sincronizar.mockResolvedValue(resultado);

    await expect(useCase.executar()).resolves.toBe(resultado);
    expect(sincronizacao.sincronizar).toHaveBeenCalledWith();
  });

  it('propaga erros da porta sem alteração', async () => {
    const erro = new Error('falha na transação');
    sincronizacao.sincronizar.mockRejectedValue(erro);

    await expect(useCase.executar()).rejects.toBe(erro);
  });
});
