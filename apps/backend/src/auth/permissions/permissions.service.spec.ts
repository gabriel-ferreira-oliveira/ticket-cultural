import { DataSource } from 'typeorm';
import { UsuarioOrmEntity } from '../../users/infrastructure/persistence/entities/usuario.orm-entity';
import { Perfil } from '../../perfis/entities/perfil.entity';
import {
  PermissionsService,
  PERMISSIONS_CACHE_TTL_MS,
} from './permissions.service';
import { RolesCatalog } from './roles-catalog';

function criarUsuario(
  id: number,
  perfilId: 1 | 2,
  opcoes: { usuarioExcluido?: boolean; perfilAtivo?: boolean } = {},
): UsuarioOrmEntity {
  return {
    id,
    idPerfil: perfilId,
    deletedAt: opcoes.usuarioExcluido ? new Date() : null,
    perfil: {
      id: perfilId,
      ativo: opcoes.perfilAtivo ?? true,
      deletedAt: null,
    } as Perfil,
  } as UsuarioOrmEntity;
}

describe('PermissionsService', () => {
  let service: PermissionsService;
  let findOne: jest.Mock;
  let dataSource: DataSource;

  beforeEach(() => {
    jest.useFakeTimers();
    RolesCatalog.clearForTests();
    RolesCatalog.register('users:read');
    RolesCatalog.register('users:create');

    findOne = jest.fn();
    dataSource = {
      getRepository: jest.fn().mockReturnValue({ findOne }),
    } as unknown as DataSource;
    service = new PermissionsService(dataSource);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('carrega o usuário pelo ID numérico e aplica a matriz do perfil', async () => {
    findOne.mockResolvedValue(criarUsuario(21, 1));

    const roles = await service.getEffectiveRoles(21);

    expect(roles).toEqual(new Set(['users:read']));
    expect(findOne).toHaveBeenCalledWith({
      where: { id: 21 },
      relations: ['perfil'],
    });
  });

  it('concede as permissões de administrador pelo perfil atual', async () => {
    findOne.mockResolvedValue(criarUsuario(22, 2));

    const roles = await service.getEffectiveRoles(22);

    expect(roles).toEqual(new Set(['users:read', 'users:create']));
  });

  it('concede evento ativo ao Funcionário sem conceder leitura da gestão geral', async () => {
    RolesCatalog.register('eventos:ver-ativo');
    RolesCatalog.register('eventos:read');
    findOne.mockResolvedValue(criarUsuario(28, 1));

    const roles = await service.getEffectiveRoles(28);

    expect(roles.has('eventos:ver-ativo')).toBe(true);
    expect(roles.has('eventos:read')).toBe(false);
  });

  it('concede a consulta operacional ao Administrador junto da leitura genérica', async () => {
    RolesCatalog.register('eventos:ver-ativo');
    RolesCatalog.register('eventos:read');
    findOne.mockResolvedValue(criarUsuario(29, 2));

    const roles = await service.getEffectiveRoles(29);

    expect(roles.has('eventos:ver-ativo')).toBe(true);
    expect(roles.has('eventos:read')).toBe(true);
  });

  it('concede somente a consulta de mapa e layout ao Funcionário', async () => {
    RolesCatalog.register('assentos:consultar-mapa');
    RolesCatalog.register('assentos:read');
    findOne.mockResolvedValue(criarUsuario(30, 1));

    const roles = await service.getEffectiveRoles(30);

    expect(roles.has('assentos:consultar-mapa')).toBe(true);
    expect(roles.has('assentos:read')).toBe(false);
  });

  it('mantém a consulta de mapa para o Administrador', async () => {
    RolesCatalog.register('assentos:consultar-mapa');
    findOne.mockResolvedValue(criarUsuario(31, 2));

    const roles = await service.getEffectiveRoles(31);

    expect(roles.has('assentos:consultar-mapa')).toBe(true);
  });

  it('nega permissões para usuário excluído, perfil inativo ou usuário ausente', async () => {
    findOne.mockResolvedValueOnce(
      criarUsuario(23, 2, { usuarioExcluido: true }),
    );
    expect(await service.getEffectiveRoles(23)).toEqual(new Set());

    findOne.mockResolvedValueOnce(criarUsuario(24, 2, { perfilAtivo: false }));
    expect(await service.getEffectiveRoles(24)).toEqual(new Set());

    findOne.mockResolvedValueOnce(null);
    expect(await service.getEffectiveRoles(25)).toEqual(new Set());
  });

  it('usa o cache e o invalida por ID numérico', async () => {
    findOne.mockResolvedValue(criarUsuario(26, 1));

    await service.getEffectiveRoles(26);
    await service.getEffectiveRoles(26);
    expect(findOne).toHaveBeenCalledTimes(1);

    service.invalidate(26);
    await service.getEffectiveRoles(26);
    expect(findOne).toHaveBeenCalledTimes(2);

    jest.advanceTimersByTime(PERMISSIONS_CACHE_TTL_MS + 1);
    await service.getEffectiveRoles(26);
    expect(findOne).toHaveBeenCalledTimes(3);
  });

  it('limpa o cache inteiro quando um perfil muda', async () => {
    findOne.mockResolvedValue(criarUsuario(27, 1));
    await service.getEffectiveRoles(27);
    service.invalidateAll();
    await service.getEffectiveRoles(27);
    expect(findOne).toHaveBeenCalledTimes(2);
  });

  it('retorna o perfil efetivo e reaproveita o cache de roles', async () => {
    findOne.mockResolvedValue(criarUsuario(28, 2));

    await expect(service.getPerfil(28)).resolves.toBe(2);
    await expect(service.getPerfil(28)).resolves.toBe(2);

    expect(findOne).toHaveBeenCalledTimes(1);
  });

  it('retorna null quando o usuário ou o perfil não é válido', async () => {
    findOne.mockResolvedValueOnce(
      criarUsuario(29, 2, { usuarioExcluido: true }),
    );
    await expect(service.getPerfil(29)).resolves.toBeNull();

    findOne.mockResolvedValueOnce(null);
    await expect(service.getPerfil(30)).resolves.toBeNull();
  });
});
