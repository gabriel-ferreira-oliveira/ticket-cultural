import { DataSource } from 'typeorm';
import { UsuarioOrmEntity } from '../../../users/infrastructure/persistence/entities/usuario.orm-entity';
import { TypeOrmUsuarioRecuperacaoAdapter } from './typeorm-usuario-recuperacao.adapter';

describe('TypeOrmUsuarioRecuperacaoAdapter', () => {
  const findOne = jest.fn();
  const update = jest.fn();
  const increment = jest.fn();
  const repository = { findOne, update, increment };
  const getRepository = jest.fn().mockReturnValue(repository);
  const dataSource = { getRepository } as unknown as DataSource;
  const adapter = new TypeOrmUsuarioRecuperacaoAdapter(dataSource);

  beforeEach(() => {
    findOne.mockReset();
    update.mockReset();
    increment.mockReset();
    getRepository.mockClear();
  });

  it('busca o usuário novo por e-mail normalizado', async () => {
    findOne.mockResolvedValue({ id: 42, email: 'ana@exemplo.com' });

    await expect(adapter.buscarPorEmail(' ANA@EXEMPLO.COM ')).resolves.toEqual({
      id: 42,
      email: 'ana@exemplo.com',
    });
    expect(getRepository.mock.calls).toEqual([[UsuarioOrmEntity]]);
    expect(findOne.mock.calls).toEqual([
      [
        {
          where: expect.objectContaining({
            email: 'ana@exemplo.com',
          }),
        },
      ],
    ]);
  });

  it('retorna null quando o usuário não existe', async () => {
    findOne.mockResolvedValue(null);
    await expect(adapter.buscarPorEmail('ana@exemplo.com')).resolves.toBeNull();
  });

  it('atualiza o hash e invalida versões de token pelo ID numérico', async () => {
    update.mockResolvedValue({ affected: 1 });
    increment.mockResolvedValue({ affected: 1 });

    await expect(
      adapter.atualizarSenha(42, 'hash-novo'),
    ).resolves.toBeUndefined();
    expect(update.mock.calls).toEqual([
      [
        42,
        {
          senhaHash: 'hash-novo',
          senhaTrocada: true,
          senhaProvisoria: false,
        },
      ],
    ]);
    expect(increment.mock.calls).toEqual([[{ id: 42 }, 'versaoToken', 1]]);
  });
});
