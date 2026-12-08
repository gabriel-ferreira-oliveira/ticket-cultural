import { JwtService } from '@nestjs/jwt';
import { UsuarioAutenticado } from '../../domain/usuario-autenticavel';
import { JwtGeradorTokenAdapter } from './jwt-gerador-token.adapter';

describe('JwtGeradorTokenAdapter', () => {
  it('assina o payload com email, sub e nome, sem role', async () => {
    const signAsync = jest.fn().mockResolvedValue('token_xyz');
    const jwtService = { signAsync } as unknown as JwtService;
    const adapter = new JwtGeradorTokenAdapter(jwtService);
    const usuario: UsuarioAutenticado = {
      id: 1,
      email: 'test@test.com',
      nome: 'Test',
      ativo: true,
      exigeAlteracaoSenha: false,
    };

    await expect(adapter.gerar(usuario)).resolves.toBe('token_xyz');
    expect(signAsync).toHaveBeenCalledWith({
      email: 'test@test.com',
      sub: 1,
      nome: 'Test',
      exigeAlteracaoSenha: false,
    });
    const payloadCalls = signAsync.mock.calls as Array<
      [Record<string, unknown>]
    >;
    expect(payloadCalls[0][0].role).toBeUndefined();
  });
});
