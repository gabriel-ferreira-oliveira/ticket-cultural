import { ADMIN_PERFIL_NOME, RolesSyncResultDto } from '@repo/utils';
import { RolesCatalog } from '../../../auth/permissions/roles-catalog';
import { CachePermissoesPort } from '../ports/cache-permissoes.port';
import { RegistradorSincronizacaoPort } from '../ports/registrador-sincronizacao.port';
import { SincronizacaoRolesTransacaoPort } from '../ports/sincronizacao-roles-transacao.port';

export class SincronizarCatalogoRoles {
  constructor(
    private readonly transacao: SincronizacaoRolesTransacaoPort,
    private readonly cache: CachePermissoesPort,
    private readonly registrador: RegistradorSincronizacaoPort,
  ) {}

  executar(): Promise<RolesSyncResultDto> {
    return this.transacao.executar(async (repositorio) => {
      const catalogRoles = RolesCatalog.all();
      const catalogSet = new Set(catalogRoles);

      const activeAcoes = await repositorio.listarAcoesAtivas();
      let removedActions = 0;
      for (const acao of activeAcoes) {
        const roleStr = `${acao.funcionalidadeNome}:${acao.acao}`;
        if (!catalogSet.has(roleStr)) {
          await repositorio.removerAcao(acao.id);
          removedActions++;
        }
      }

      const activeFuncs = await repositorio.listarFuncionalidadesAtivas();
      for (const func of activeFuncs) {
        const remainingActiveAcoes = (func.acoes || []).filter(
          (a) => a.deletedAt === null,
        );
        if (remainingActiveAcoes.length === 0) {
          await repositorio.removerFuncionalidade(func.id);
        }
      }

      const catalogFuncNames = new Set(
        catalogRoles.map((role) => role.split(':')[0]),
      );
      const currentActiveFuncs =
        await repositorio.listarFuncionalidadesAtivas();
      const funcMap = new Map(currentActiveFuncs.map((f) => [f.nome, f]));

      for (const funcNome of catalogFuncNames) {
        if (!funcMap.has(funcNome)) {
          const newFunc = await repositorio.criarFuncionalidade(funcNome);
          funcMap.set(funcNome, newFunc);
        }
      }

      const currentActiveAcoes = await repositorio.listarAcoesAtivas();
      const activeRoleKeys = new Set(
        currentActiveAcoes.map((a) => `${a.funcionalidadeNome}:${a.acao}`),
      );

      let addedActions = 0;
      for (const role of catalogRoles) {
        if (!activeRoleKeys.has(role)) {
          const [funcNome, acaoNome] = role.split(':');
          const func = funcMap.get(funcNome);
          if (func) {
            await repositorio.criarAcao(func.id, acaoNome);
            addedActions++;
          }
        }
      }

      const allActiveAcoes = await repositorio.listarAcoesAtivas();
      const totalActiveActions = allActiveAcoes.length;
      const targetAcaoIds = allActiveAcoes.map((a) => a.id);

      const adminPerfil = await repositorio.buscarPerfilAdministrador();
      let perfilUpdated = false;

      if (!adminPerfil) {
        await repositorio.criarPerfilAdministrador(targetAcaoIds);
        perfilUpdated = true;
        this.registrador.log(
          `Perfil "${ADMIN_PERFIL_NOME}" criado com sucesso.`,
        );
      } else {
        const currentAcaoIds = new Set(adminPerfil.acaoIds);
        const isDifferent =
          currentAcaoIds.size !== targetAcaoIds.length ||
          targetAcaoIds.some((id) => !currentAcaoIds.has(id));

        if (isDifferent) {
          await repositorio.atualizarAcoesPerfil(adminPerfil.id, targetAcaoIds);
          perfilUpdated = true;
          this.registrador.log(
            `Roles do perfil "${ADMIN_PERFIL_NOME}" sincronizadas.`,
          );
        }
      }

      if (addedActions > 0 || removedActions > 0 || perfilUpdated) {
        this.cache.invalidarTodas();
      }

      return {
        addedActions,
        removedActions,
        totalActiveActions,
      };
    });
  }
}
