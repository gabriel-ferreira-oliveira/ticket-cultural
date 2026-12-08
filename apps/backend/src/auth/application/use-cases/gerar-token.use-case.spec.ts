import { UsuarioAutenticado } from '../../domain/usuario-autenticavel';
import { GerarToken } from './gerar-token.use-case';

describe('GerarToken', () => {
  it('devolve o access_token produzido pelo gerador', async () => {
    const geradorToken: {
      gerar: jest.Mock;
    } = {
      gerar: jest.fn().mockResolvedValue('token_xyz'),
    };
    const useCase = new GerarToken(geradorToken);
    const usuario: UsuarioAutenticado = {
      id: 1,
      email: 'test@test.com',
      nome: 'Test',
      ativo: true,
      exigeAlteracaoSenha: false,
    };

    await expect(useCase.executar(usuario)).resolves.toEqual({
      access_token: 'token_xyz',
    });
    expect(geradorToken.gerar).toHaveBeenCalledWith(usuario);
  });
});
