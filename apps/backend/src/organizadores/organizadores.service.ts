import { Injectable } from '@nestjs/common';
import { CrudEscritaPort } from '../common/crud/application/ports/crud-escrita.port';
import { AuthenticatedUser } from '../common/crud/crud.types';
import { CriarOrganizadorUseCase } from './application/use-cases/criar-organizador.use-case';
import { EditarOrganizadorUseCase } from './application/use-cases/editar-organizador.use-case';
import { ExcluirOrganizadorUseCase } from './application/use-cases/excluir-organizador.use-case';
import { ListarOrganizadoresAtivosUseCase } from './application/use-cases/listar-organizadores-ativos.use-case';
import { ReativarOrganizadorUseCase } from './application/use-cases/reativar-organizador.use-case';
import {
  CreateOrganizadorDto,
  UpdateOrganizadorDto,
} from './dto/organizador.dto';
import { Organizador } from './organizador.entity';
import { ListarOrganizadoresDesativadosUseCase } from './application/use-cases/listar-organizadores-desativados.use-case';

@Injectable()
export class OrganizadoresService implements CrudEscritaPort<
  Organizador,
  CreateOrganizadorDto,
  UpdateOrganizadorDto
> {
  constructor(
    private readonly criarOrganizador: CriarOrganizadorUseCase,
    private readonly editarOrganizador: EditarOrganizadorUseCase,
    private readonly excluirOrganizador: ExcluirOrganizadorUseCase,
    private readonly reativarOrganizador: ReativarOrganizadorUseCase,
    private readonly listarOrganizadoresAtivos: ListarOrganizadoresAtivosUseCase,
    private readonly listarOrganizadoresDesativados: ListarOrganizadoresDesativadosUseCase
  ) {}

  create(
    dto: CreateOrganizadorDto,
    user: AuthenticatedUser | null,
  ): Promise<Organizador> {
    return this.criarOrganizador.executar(dto, user);
  }

  update(
    id: string,
    dto: UpdateOrganizadorDto,
    user: AuthenticatedUser | null,
  ): Promise<Organizador> {
    return this.editarOrganizador.executar(id, dto, user);
  }

  remove(
    id: string,
    version: number,
    user: AuthenticatedUser | null,
  ): Promise<void> {
    return this.excluirOrganizador.executar(id, version, user);
  }

  listarAtivos(): Promise<Organizador[]> {
    return this.listarOrganizadoresAtivos.executar();
  }

  listarInativos(): Promise<Organizador[]> {
    return this.listarOrganizadoresDesativados.executar();
  }

  reativar(
    id: string,
    version: number,
    user: AuthenticatedUser | null,
  ): Promise<Organizador> {
    return this.reativarOrganizador.executar(id, version, user);
  }
}
