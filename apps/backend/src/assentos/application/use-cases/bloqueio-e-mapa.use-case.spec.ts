import { BloqueioComIngressoError } from '../../domain/errors/bloqueio-com-ingresso.error';
import { BloqueioEscopoInvalidoError } from '../../domain/errors/bloqueio-escopo-invalido.error';
import { BloqueioForaDaJanelaError } from '../../domain/errors/bloqueio-fora-da-janela.error';
import { BloqueioJaExisteError } from '../../domain/errors/bloqueio-ja-existe.error';
import {
  AlteracaoBloqueio,
  BloqueioAssentoRepositorioPort,
  BloqueioRegistro,
  FiltroBloqueioListagem,
  NovoBloqueio,
} from '../ports/bloqueio-assento-repositorio.port';
import {
  AssentoRegistro,
  AssentoRepositorioPort,
  FiltroAssento,
  NovoAssento,
} from '../ports/assento-repositorio.port';
import {
  EventoConsultaPort,
  EventoResumo,
} from '../ports/evento-consulta.port';
import { IngressoConsultaPort } from '../ports/ingresso-consulta.port';
import { RelogioPort } from '../ports/relogio.port';
import {
  AuditoriaPort,
  RegistroAuditoria,
} from '../../../common/audit/application/ports/auditoria.port';
import { TransacaoPort } from '../../../common/transaction/transacao.port';
import { BloquearAssentos } from './bloquear-assentos.use-case';
import { ConsultarMapa } from './consultar-mapa.use-case';
import { DesbloquearAssentos } from './desbloquear-assentos.use-case';
import { EditarBloqueio } from './editar-bloqueio.use-case';
import { ListarAssentos } from './listar-assentos.use-case';
import { ListarBloqueios } from './listar-bloqueios.use-case';

class FakeTransacao implements TransacaoPort {
  executar<T>(fn: () => Promise<T>): Promise<T> {
    return fn();
  }
}

class FakeAssentoRepositorio implements AssentoRepositorioPort {
  public itens: AssentoRegistro[] = [];

  criar(dados: NovoAssento): Promise<AssentoRegistro> {
    const item: AssentoRegistro = {
      id: `assento-${this.itens.length + 1}`,
      ...dados,
      version: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.itens.push(item);
    return Promise.resolve(item);
  }

  criarEmLote(dados: NovoAssento[]): Promise<AssentoRegistro[]> {
    return Promise.all(dados.map((item) => this.criar(item)));
  }

  buscarPorId(id: string): Promise<AssentoRegistro | null> {
    return Promise.resolve(this.itens.find((item) => item.id === id) ?? null);
  }

  carregarParaBloqueio(assentoIds: string[]): Promise<AssentoRegistro[]> {
    return Promise.resolve(
      this.itens.filter((item) => assentoIds.includes(item.id)),
    );
  }

  carregarParaEmissao(assentoIds: string[]): Promise<AssentoRegistro[]> {
    return Promise.resolve(
      this.itens.filter((item) => assentoIds.includes(item.id)),
    );
  }

  buscarPorIdentificacao(
    fila: string,
    numero: number,
  ): Promise<AssentoRegistro | null> {
    return Promise.resolve(
      this.itens.find((item) => item.fila === fila && item.numero === numero) ??
        null,
    );
  }

  listar(
    _filtro: FiltroAssento,
    page: number,
    limit: number,
  ): Promise<{ items: AssentoRegistro[]; total: number }> {
    const inicio = (page - 1) * limit;
    return Promise.resolve({
      items: this.itens.slice(inicio, inicio + limit),
      total: this.itens.length,
    });
  }

  atualizar(): Promise<AssentoRegistro | null> {
    return Promise.resolve(null);
  }
}

class FakeBloqueioRepositorio implements BloqueioAssentoRepositorioPort {
  public itens: BloqueioRegistro[] = [];
  private sequencia = 1;

  criarEmLote(dados: NovoBloqueio[]): Promise<BloqueioRegistro[]> {
    return Promise.resolve(
      dados.map((item) => {
        const registro: BloqueioRegistro = {
          id: `bloqueio-${this.sequencia++}`,
          ...item,
          desbloqueadoEm: null,
          usuarioDesbloqueioId: null,
          version: 1,
        };
        this.itens.push(registro);
        return registro;
      }),
    );
  }

  buscarPorId(id: string): Promise<BloqueioRegistro | null> {
    return Promise.resolve(this.itens.find((item) => item.id === id) ?? null);
  }

  listarAtivosPorAssentoIds(assentoIds: string[]): Promise<BloqueioRegistro[]> {
    return Promise.resolve(
      this.itens.filter(
        (item) =>
          assentoIds.includes(item.assentoId) && item.desbloqueadoEm === null,
      ),
    );
  }

  listarVigentes(eventoId: string): Promise<BloqueioRegistro[]> {
    return Promise.resolve(
      this.itens.filter(
        (item) =>
          item.desbloqueadoEm === null &&
          (item.eventoId === null || item.eventoId === eventoId),
      ),
    );
  }

  listar(
    filtro: FiltroBloqueioListagem,
    page: number,
    limit: number,
  ): Promise<{ items: BloqueioRegistro[]; total: number }> {
    const filtrados = this.itens.filter((item) => {
      if (filtro.ativo === false) {
        return item.desbloqueadoEm !== null;
      }
      if (item.desbloqueadoEm !== null) {
        return false;
      }
      if (filtro.assentoId && item.assentoId !== filtro.assentoId) {
        return false;
      }
      if (
        filtro.eventoId &&
        item.eventoId !== null &&
        item.eventoId !== filtro.eventoId
      ) {
        return false;
      }
      return true;
    });
    const inicio = (page - 1) * limit;
    return Promise.resolve({
      items: filtrados.slice(inicio, inicio + limit),
      total: filtrados.length,
    });
  }

  atualizar(
    id: string,
    dados: AlteracaoBloqueio,
  ): Promise<BloqueioRegistro | null> {
    const indice = this.itens.findIndex((item) => item.id === id);
    if (indice < 0 || this.itens[indice].version !== dados.version) {
      return Promise.resolve(null);
    }
    const atual = this.itens[indice];
    const atualizado: BloqueioRegistro = {
      ...atual,
      ...(dados.motivo !== undefined ? { motivo: dados.motivo } : {}),
      ...(dados.abrangencia !== undefined
        ? { abrangencia: dados.abrangencia }
        : {}),
      ...(dados.eventoId !== undefined ? { eventoId: dados.eventoId } : {}),
      ...(dados.observacao !== undefined
        ? { observacao: dados.observacao }
        : {}),
      version: atual.version + 1,
    };
    this.itens[indice] = atualizado;
    return Promise.resolve(atualizado);
  }

  desbloquear(
    id: string,
    usuarioId: number,
    quando: Date,
  ): Promise<BloqueioRegistro | null> {
    const indice = this.itens.findIndex((item) => item.id === id);
    if (indice < 0 || this.itens[indice].desbloqueadoEm) {
      return Promise.resolve(null);
    }
    const atualizado: BloqueioRegistro = {
      ...this.itens[indice],
      desbloqueadoEm: quando,
      usuarioDesbloqueioId: usuarioId,
      version: this.itens[indice].version + 1,
    };
    this.itens[indice] = atualizado;
    return Promise.resolve(atualizado);
  }
}

class FakeEventoConsulta implements EventoConsultaPort {
  public eventos: EventoResumo[] = [];

  buscarEvento(id: string): Promise<EventoResumo | null> {
    return Promise.resolve(
      this.eventos.find((evento) => evento.id === id) ?? null,
    );
  }

  listarEventosFuturos(): Promise<EventoResumo[]> {
    return Promise.resolve(this.eventos);
  }
}

class FakeIngressoConsulta implements IngressoConsultaPort {
  public validos = new Set<string>();

  buscarAssentosComIngresso(assentoIds: string[]): Promise<Set<string>> {
    return Promise.resolve(
      new Set(assentoIds.filter((id) => this.validos.has(id))),
    );
  }

  buscarAssentosComIngressoFuturo(assentoIds: string[]): Promise<Set<string>> {
    return Promise.resolve(
      new Set(assentoIds.filter((id) => this.validos.has(id))),
    );
  }

  buscarAssentosComIngressoValidoNoEscopo(
    assentoIds: string[],
  ): Promise<Set<string>> {
    return Promise.resolve(
      new Set(assentoIds.filter((id) => this.validos.has(id))),
    );
  }
}

class FakeRelogio implements RelogioPort {
  constructor(public data: Date) {}
  agora(): Date {
    return this.data;
  }
}

class FakeAuditoria implements AuditoriaPort {
  public registros: RegistroAuditoria[] = [];
  registrar(registro: RegistroAuditoria): Promise<void> {
    this.registros.push(registro);
    return Promise.resolve();
  }
}

describe('Bloqueio e mapa de assentos', () => {
  let assentos: FakeAssentoRepositorio;
  let bloqueios: FakeBloqueioRepositorio;
  let eventos: FakeEventoConsulta;
  let ingressos: FakeIngressoConsulta;
  let relogio: FakeRelogio;
  let auditoria: FakeAuditoria;
  let bloquear: BloquearAssentos;
  let editar: EditarBloqueio;
  let desbloquear: DesbloquearAssentos;
  let consultarMapa: ConsultarMapa;
  let listarAssentos: ListarAssentos;
  let listarBloqueios: ListarBloqueios;
  let assentoA1: AssentoRegistro;
  let assentoA2: AssentoRegistro;

  beforeEach(async () => {
    assentos = new FakeAssentoRepositorio();
    bloqueios = new FakeBloqueioRepositorio();
    eventos = new FakeEventoConsulta();
    ingressos = new FakeIngressoConsulta();
    relogio = new FakeRelogio(new Date('2026-12-01T12:00:00Z'));
    auditoria = new FakeAuditoria();

    assentoA1 = await assentos.criar({
      fila: 'A',
      numero: 1,
      tipo: 'SIMPLES',
      preferencial: false,
      ultimoUsuarioId: null,
    });
    assentoA2 = await assentos.criar({
      fila: 'A',
      numero: 2,
      tipo: 'DUPLO',
      preferencial: false,
      ultimoUsuarioId: null,
    });
    await assentos.criar({
      fila: 'IMP',
      numero: 1,
      tipo: 'SIMPLES',
      preferencial: false,
      ultimoUsuarioId: null,
    });
    eventos.eventos = [
      { id: 'evento-1', inicio: new Date('2026-12-10T19:00:00Z') },
    ];

    bloquear = new BloquearAssentos(
      assentos,
      bloqueios,
      eventos,
      ingressos,
      relogio,
      auditoria,
      new FakeTransacao(),
    );
    editar = new EditarBloqueio(
      bloqueios,
      eventos,
      ingressos,
      relogio,
      auditoria,
    );
    desbloquear = new DesbloquearAssentos(
      bloqueios,
      eventos,
      relogio,
      auditoria,
    );
    consultarMapa = new ConsultarMapa(assentos, bloqueios, eventos, ingressos);
    listarAssentos = new ListarAssentos(
      assentos,
      bloqueios,
      eventos,
      ingressos,
    );
    listarBloqueios = new ListarBloqueios(bloqueios);
  });

  it('bloqueia vários assentos para um evento futuro e audita', async () => {
    const criados = await bloquear.executar(
      {
        assentoIds: [assentoA1.id, assentoA2.id],
        motivo: 'MANUTENCAO',
        abrangencia: 'EVENTO',
        eventoId: 'evento-1',
        observacao: 'Revisão',
      },
      1,
    );

    expect(criados).toHaveLength(2);
    expect(criados[0]).toMatchObject({
      eventoId: 'evento-1',
      motivo: 'MANUTENCAO',
      abrangencia: 'EVENTO',
      usuarioId: 1,
    });
    expect(auditoria.registros).toHaveLength(2);
  });

  it('rejeita reserva para todos os eventos', async () => {
    await expect(
      bloquear.executar(
        {
          assentoIds: [assentoA1.id],
          motivo: 'RESERVA',
          abrangencia: 'TODOS',
        },
        1,
      ),
    ).rejects.toBeInstanceOf(BloqueioEscopoInvalidoError);
  });

  it('rejeita bloqueio com ingresso válido no escopo', async () => {
    ingressos.validos.add(assentoA1.id);

    await expect(
      bloquear.executar(
        {
          assentoIds: [assentoA1.id],
          motivo: 'MANUTENCAO',
          abrangencia: 'EVENTO',
          eventoId: 'evento-1',
        },
        1,
      ),
    ).rejects.toBeInstanceOf(BloqueioComIngressoError);
  });

  it('rejeita sobreposição de bloqueios', async () => {
    await bloquear.executar(
      {
        assentoIds: [assentoA1.id],
        motivo: 'MANUTENCAO',
        abrangencia: 'TODOS',
      },
      1,
    );

    await expect(
      bloquear.executar(
        {
          assentoIds: [assentoA1.id],
          motivo: 'MANUTENCAO',
          abrangencia: 'EVENTO',
          eventoId: 'evento-1',
        },
        1,
      ),
    ).rejects.toBeInstanceOf(BloqueioJaExisteError);
  });

  it('edita bloqueio com versão atual', async () => {
    const [criado] = await bloquear.executar(
      {
        assentoIds: [assentoA1.id],
        motivo: 'MANUTENCAO',
        abrangencia: 'TODOS',
      },
      1,
    );

    const atualizado = await editar.executar(
      criado.id,
      { observacao: 'Nova observação', version: criado.version },
      2,
    );

    expect(atualizado.observacao).toBe('Nova observação');
    expect(atualizado.version).toBe(2);
  });

  it('desbloqueia antes do evento e rejeita depois', async () => {
    const [criado] = await bloquear.executar(
      {
        assentoIds: [assentoA1.id],
        motivo: 'MANUTENCAO',
        abrangencia: 'EVENTO',
        eventoId: 'evento-1',
      },
      1,
    );

    const [desbloqueado] = await desbloquear.executar(
      { bloqueioIds: [criado.id] },
      2,
    );
    expect(desbloqueado.desbloqueadoEm).not.toBeNull();

    const [outro] = await bloquear.executar(
      {
        assentoIds: [assentoA2.id],
        motivo: 'MANUTENCAO',
        abrangencia: 'EVENTO',
        eventoId: 'evento-1',
      },
      1,
    );

    relogio.data = new Date('2026-12-10T19:00:00Z');
    await expect(
      desbloquear.executar({ bloqueioIds: [outro.id] }, 2),
    ).rejects.toBeInstanceOf(BloqueioForaDaJanelaError);
  });

  it('consulta o mapa com ocupado e bloqueado, sem IMP', async () => {
    await bloquear.executar(
      {
        assentoIds: [assentoA2.id],
        motivo: 'MANUTENCAO',
        abrangencia: 'EVENTO',
        eventoId: 'evento-1',
      },
      1,
    );
    ingressos.validos.add(assentoA1.id);

    const mapa = await consultarMapa.executar('evento-1');

    expect(mapa.assentos).toHaveLength(2);
    expect(mapa.assentos.map((item) => item.fila)).not.toContain('IMP');
    expect(
      mapa.assentos.find((item) => item.assentoId === assentoA1.id)?.situacao,
    ).toBe('OCUPADO');
    expect(
      mapa.assentos.find((item) => item.assentoId === assentoA2.id)?.situacao,
    ).toBe('BLOQUEADO_MANUTENCAO');
  });

  it('lista assentos com situação e filtra por ocupado', async () => {
    await bloquear.executar(
      {
        assentoIds: [assentoA2.id],
        motivo: 'MANUTENCAO',
        abrangencia: 'EVENTO',
        eventoId: 'evento-1',
      },
      1,
    );
    ingressos.validos.add(assentoA1.id);

    const lista = await listarAssentos.executar({
      eventoId: 'evento-1',
      page: 1,
      limit: 10,
    });
    expect(lista.total).toBe(3);
    expect(lista.items.find((item) => item.id === assentoA1.id)?.situacao).toBe(
      'OCUPADO',
    );

    const ocupados = await listarAssentos.executar({
      eventoId: 'evento-1',
      situacao: 'OCUPADO',
      page: 1,
      limit: 10,
    });
    expect(ocupados.items.map((item) => item.id)).toEqual([assentoA1.id]);
    expect(ocupados.total).toBe(1);
  });

  it('lista bloqueios ativos com filtro por assento', async () => {
    await bloquear.executar(
      {
        assentoIds: [assentoA1.id, assentoA2.id],
        motivo: 'MANUTENCAO',
        abrangencia: 'EVENTO',
        eventoId: 'evento-1',
      },
      1,
    );

    const todos = await listarBloqueios.executar({ page: 1, limit: 10 });
    expect(todos.total).toBe(2);

    const filtrados = await listarBloqueios.executar({
      assentoId: assentoA2.id,
      page: 1,
      limit: 10,
    });
    expect(filtrados.items).toHaveLength(1);
    expect(filtrados.items[0].assentoId).toBe(assentoA2.id);
  });
});
