import { Injectable } from '@nestjs/common';
import type { ComprovanteIngressoDto } from '@repo/utils';
import type { AuthenticatedUser } from '../common/crud/crud.types';
import { CrudDeps, CrudService } from '../common/crud/crud.service';
import { CancelarIngresso } from './application/use-cases/cancelar-ingresso.use-case';
import { EmitirIngresso } from './application/use-cases/emitir-ingresso.use-case';
import { ObterComprovante } from './application/use-cases/obter-comprovante.use-case';
import { ReimprimirIngresso } from './application/use-cases/reimprimir-ingresso.use-case';
import { TrocarAssento } from './application/use-cases/trocar-assento.use-case';
import type { CancelarIngressoDto } from './dto/cancelar-ingresso.dto';
import type { EmitirIngressoDto } from './dto/emitir-ingresso.dto';
import type { ReimprimirIngressoDto } from './dto/reimprimir-ingresso.dto';
import type { TrocarAssentoDto } from './dto/trocar-assento.dto';
import { Ingresso } from './entities/ingresso.entity';
import {
  ingressoCrudConfig,
  type AtualizarIngressoDtoType,
} from './ingressos.config';

@Injectable()
export class IngressosService extends CrudService<
  Ingresso,
  EmitirIngressoDto,
  AtualizarIngressoDtoType
> {
  constructor(
    deps: CrudDeps,
    private readonly emitirUseCase: EmitirIngresso,
    private readonly reimprimirUseCase: ReimprimirIngresso,
    private readonly cancelarUseCase: CancelarIngresso,
    private readonly trocarUseCase: TrocarAssento,
    private readonly comprovanteUseCase: ObterComprovante,
  ) {
    super(deps, ingressoCrudConfig);
  }

  emitir(
    dto: EmitirIngressoDto,
    user: AuthenticatedUser | null,
  ): Promise<Ingresso> {
    return this.emitirUseCase.executar(dto, user);
  }

  reimprimir(
    id: number,
    dto: ReimprimirIngressoDto,
    user: AuthenticatedUser | null,
  ): Promise<ComprovanteIngressoDto> {
    return this.reimprimirUseCase.executar(id, dto, user);
  }

  cancelar(
    id: number,
    dto: CancelarIngressoDto,
    user: AuthenticatedUser | null,
  ): Promise<Ingresso> {
    return this.cancelarUseCase.executar(id, dto, user);
  }

  trocar(
    id: number,
    dto: TrocarAssentoDto,
    user: AuthenticatedUser | null,
  ): Promise<Ingresso> {
    return this.trocarUseCase.executar(id, dto, user);
  }

  obterComprovante(id: number): Promise<ComprovanteIngressoDto> {
    return this.comprovanteUseCase.executar(id);
  }
}
