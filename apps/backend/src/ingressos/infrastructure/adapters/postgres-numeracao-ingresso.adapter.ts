import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { TransacaoContext } from '../../../common/transaction/transacao-context';
import { NumeracaoIngressoPort } from '../../application/ports/numeracao-ingresso.port';

@Injectable()
export class PostgresNumeracaoIngressoAdapter
  implements NumeracaoIngressoPort
{
  constructor(
    private readonly dataSource: DataSource,
    private readonly transacao: TransacaoContext,
  ) {}

  async proximoNumero(ano: number): Promise<string> {
    const manager = this.transacao.atual() ?? this.dataSource.manager;
    const resultado = (await manager.query(
      `SELECT nextval('ingressos_numero_seq') AS valor`,
    )) as Array<{ valor: string | number }>;

    const valor = Number(resultado?.[0]?.valor);
    if (!Number.isSafeInteger(valor) || valor <= 0) {
      throw new Error('Não foi possível gerar o número do ingresso');
    }

    return `${ano}-${String(valor).padStart(6, '0')}`;
  }
}
