import { Organizador } from '../../organizador.entity';
import { CreateOrganizadorDto } from '../../dto/organizador.dto';
import { CampoUnicoOrganizador } from '../../domain/organizador.domain';
import { OrganizadorAtivoPort } from './organizador-ativo.port';

export type { CampoUnicoOrganizador } from '../../domain/organizador.domain';

export interface OrganizadorRepositorioPort extends OrganizadorAtivoPort {
  existeCampoUnico(
    campo: CampoUnicoOrganizador,
    valor: string,
    excluirId?: string,
  ): Promise<boolean>;
  criar(
    input: CreateOrganizadorDto,
    usuarioId: number | null,
  ): Promise<Organizador>;
  buscarPorId(
    id: string,
    incluirExcluido?: boolean,
  ): Promise<Organizador | null>;
  editar(
    id: string,
    version: number,
    input: Partial<CreateOrganizadorDto>,
    usuarioId: number | null,
  ): Promise<Organizador | null>;
  excluir(
    id: string,
    version: number,
    usuarioId: number | null,
  ): Promise<boolean>;
  reativar(
    id: string,
    version: number,
    usuarioId: number | null,
  ): Promise<Organizador | null>;
  listarAtivos(): Promise<Organizador[]>;

  listarDesativados(): Promise<Organizador[]>;
}

export const ORGANIZADOR_REPOSITORIO_PORT = Symbol(
  'ORGANIZADOR_REPOSITORIO_PORT',
);
