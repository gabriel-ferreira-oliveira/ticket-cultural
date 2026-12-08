import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type {
  LogAcessoPort,
  RegistroAcesso,
  RegistroAcessoNegado,
} from '../../application/ports/log-acesso.port';
import type {
  ConsultaLogsAcesso,
  ListaLogsAcesso,
  LogAcessoConsultaPort,
} from '../../application/ports/log-acesso-consulta.port';
import { LogAcesso } from '../entities/log-acesso.entity';

@Injectable()
export class TypeOrmLogAcessoAdapter
  implements LogAcessoPort, LogAcessoConsultaPort
{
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

  async listar(input: ConsultaLogsAcesso): Promise<ListaLogsAcesso> {
    const pagina = Math.max(1, input.pagina);
    const limite = Math.min(100, Math.max(1, input.limite));
    const [dados, total] = await this.repositorio.findAndCount({
      order: { createdAt: 'DESC' },
      skip: (pagina - 1) * limite,
      take: limite,
    });

    return {
      dados: dados.map((item) => ({
        id: item.id,
        usuarioId: item.usuarioId,
        email: item.email,
        evento: item.evento,
        origem: item.origem,
        userAgent: item.userAgent,
        detalhe: item.detalhe,
        createdAt: item.createdAt,
      })),
      total,
      pagina,
      limite,
    };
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
