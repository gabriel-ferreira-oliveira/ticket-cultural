import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TransacaoContext } from '../../../transaction/transacao-context';
import {
  AuditoriaPort,
  RegistroAuditoria,
} from '../../application/ports/auditoria.port';
import { LogAuditoria } from '../../entities/log-auditoria.entity';

@Injectable()
export class TypeOrmAuditoriaAdapter implements AuditoriaPort {
  constructor(
    @InjectRepository(LogAuditoria)
    private readonly repositorio: Repository<LogAuditoria>,
    private readonly transacao: TransacaoContext,
  ) {}

  async registrar(registro: RegistroAuditoria): Promise<void> {
    const repositorio =
      this.transacao.atual()?.getRepository(LogAuditoria) ?? this.repositorio;
    const log = repositorio.create({
      usuarioId: registro.usuarioId,
      acao: registro.acao,
      recurso: registro.recurso,
      recursoId: registro.recursoId,
      valoresAnteriores: registro.valoresAnteriores ?? null,
      valoresNovos: registro.valoresNovos ?? null,
      correlationId: registro.correlationId ?? null,
    });

    await repositorio.save(log);
  }
}
