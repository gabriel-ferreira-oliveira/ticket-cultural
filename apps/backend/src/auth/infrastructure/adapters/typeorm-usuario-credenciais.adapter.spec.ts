import { DataSource } from 'typeorm';
import { UsuarioOrmEntity } from '../../../users/infrastructure/persistence/entities/usuario.orm-entity';
import { TypeOrmUsuarioCredenciaisAdapter } from './typeorm-usuario-credenciais.adapter';

describe('TypeOrmUsuarioCredenciaisAdapter', () => {
  const getOne = jest.fn();
  const queryBuilder = {
    addSelect: jest.fn().mockReturnThis(),
    innerJoinAndSelect: jest.fn().mockReturnThis(),
    withDeleted: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    getOne,
  };
  const createQueryBuilder = jest.fn().mockReturnValue(queryBuilder);
  const repository = { createQueryBuilder };
  const getRepository = jest.fn().mockReturnValue(repository);
  const dataSource = { getRepository } as unknown as DataSource;
  const adapter = new TypeOrmUsuarioCredenciaisAdapter(dataSource);

  beforeEach(() => {
    getOne.mockReset();
    createQueryBuilder.mockClear();
    getRepository.mockClear();
    queryBuilder.addSelect.mockClear();
    queryBuilder.innerJoinAndSelect.mockClear();
    queryBuilder.withDeleted.mockClear();
    queryBuilder.where.mockClear();
    queryBuilder.andWhere.mockClear();
  });

  it('carrega credenciais e nome pela entidade Usuario nova', async () => {
    getOne.mockResolvedValue({
      id: 42,
      email: 'ana@exemplo.com',
      senhaHash: 'hash-interno',
      senhaTrocada: true,
      senhaProvisoria: false,
      idPerfil: 1,
      tentativasFalhas: 0,
      bloqueadoAte: null,
      deletedAt: null,
      funcionario: { pessoa: { nome: 'Ana' } },
    });

    await expect(
      adapter.buscarPorEmailComSenha(' ANA@EXEMPLO.COM '),
    ).resolves.toEqual({
      id: 42,
      email: 'ana@exemplo.com',
      nome: 'Ana',
      ativo: true,
      senha: 'hash-interno',
      exigeAlteracaoSenha: false,
      tentativasFalhas: 0,
      bloqueadoAte: null,
    });
    expect(getRepository.mock.calls).toEqual([[UsuarioOrmEntity]]);
    expect(createQueryBuilder.mock.calls).toEqual([['usuario']]);
    expect(queryBuilder.addSelect.mock.calls).toEqual([['usuario.senhaHash']]);
    expect(queryBuilder.withDeleted).toHaveBeenCalled();
    expect(queryBuilder.where.mock.calls).toEqual([
      ['LOWER(usuario.email) = LOWER(:email)', { email: 'ANA@EXEMPLO.COM' }],
    ]);
  });

  it('isenta Administrador com senha inicial da troca obrigatória', async () => {
    getOne.mockResolvedValue({
      id: 42,
      email: 'admin@exemplo.com',
      senhaHash: 'hash-interno',
      senhaTrocada: false,
      senhaProvisoria: false,
      idPerfil: 2,
      tentativasFalhas: 0,
      bloqueadoAte: null,
      deletedAt: null,
      funcionario: { pessoa: { nome: 'Admin' } },
    });

    await expect(
      adapter.buscarPorEmailComSenha('admin@exemplo.com'),
    ).resolves.toEqual(
      expect.objectContaining({
        exigeAlteracaoSenha: false,
      }),
    );
  });

  it('exige troca de senha temporária mesmo para Administrador', async () => {
    getOne.mockResolvedValue({
      id: 42,
      email: 'admin@exemplo.com',
      senhaHash: 'hash-interno',
      senhaTrocada: true,
      senhaProvisoria: true,
      idPerfil: 2,
      tentativasFalhas: 0,
      bloqueadoAte: null,
      deletedAt: null,
      funcionario: { pessoa: { nome: 'Admin' } },
    });

    await expect(
      adapter.buscarPorEmailComSenha('admin@exemplo.com'),
    ).resolves.toEqual(
      expect.objectContaining({
        exigeAlteracaoSenha: true,
      }),
    );
  });

  it('retorna null quando as credenciais não correspondem a um usuário', async () => {
    getOne.mockResolvedValue(null);

    await expect(
      adapter.buscarPorEmailComSenha('nao@existe.com'),
    ).resolves.toBeNull();
  });
});
