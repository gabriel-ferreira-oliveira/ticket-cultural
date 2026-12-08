import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type {
  LogAcessoPort,
  RegistroAcesso,
  RegistroAcessoNegado,
} from '../../application/ports/log-acesso.port';
import { LogAcesso } from '../entities/log-acesso.entity';

@Injectable()
export class TypeOrmLogAcessoAdapter implements LogAcessoPort {
  constructor(
    @InjectRepository(LogAcesso)
    private readonly repositorio: Repository<LogAcesso>,
  ) {}

  async registrarEvento(registro: RegistroAcesso): Promise<void> {
    await this.repositorio.save(
      this.repositorio.create({
        usuarioId: registro.usuarioId ?? null,
        email: registro.email,
        evento: registro.evento,
        origem: registro.origem ?? null,
        userAgent: registro.userAgent ?? null,
        detalhe: registro.detalhe ?? null,
      }),
    );
  }

  async registrarAcessoNegado(registro: RegistroAcessoNegado): Promise<void> {
    const usuarioId =
      typeof registro.usuarioId === 'number'
        ? registro.usuarioId
        : Number(registro.usuarioId);

    await this.registrarEvento({
      usuarioId: Number.isSafeInteger(usuarioId) ? usuarioId : null,
      email: '',
      evento: 'ACESSO_NEGADO',
      origem: registro.origem,
      detalhe: registro.funcionalidadeTentada,
    });
  }
}
