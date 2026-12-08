import { TipoAssento } from '@repo/utils';
import { AssentoJaCadastradoError } from '../../domain/errors/assento-ja-cadastrado.error';
import { AssentoTemIngressoError } from '../../domain/errors/assento-tem-ingresso.error';
import { SequenciaComConflitosError } from '../../domain/errors/sequencia-com-conflitos.error';
import { VersaoAssentoConflitanteError } from '../../domain/errors/versao-assento-conflitante.error';
import {
  AlteracaoAssento,
  AssentoRegistro,
  AssentoRepositorioPort,
  FiltroAssento,
  NovoAssento,
} from '../ports/assento-repositorio.port';
import {
  AuditoriaPort,
  RegistroAuditoria,
} from '../../../common/audit/application/ports/auditoria.port';
import { IngressoConsultaPort } from '../ports/ingresso-consulta.port';
import { AlterarAssento } from './alterar-assento.use-case';
import { CadastrarAssento } from './cadastrar-assento.use-case';
import { CadastrarAssentosEmSequencia } from './cadastrar-assentos-em-sequencia.use-case';
import { PrevisualizarSequencia } from './previsualizar-sequencia.use-case';

class FakeAssentoRepositorio implements AssentoRepositorioPort {
  public readonly itens: AssentoRegistro[] = [];
  public criarEmLoteChamado = 0;
  private sequencia = 1;

  criar(dados: NovoAssento): Promise<AssentoRegistro> {
    const agora = new Date();
    const item: AssentoRegistro = {
      id: `assento-${this.sequencia++}`,
      fila: dados.fila,
      numero: dados.numero,
      tipo: dados.tipo,
      preferencial: dados.preferencial,
      version: 1,
      createdAt: agora,
      updatedAt: agora,
      ultimoUsuarioId: dados.ultimoUsuarioId,
    };
    this.itens.push(item);
    return Promise.resolve(item);
  }

  criarEmLote(dados: NovoAssento[]): Promise<AssentoRegistro[]> {
    this.criarEmLoteChamado++;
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
    filtro: FiltroAssento,
    page: number,
    limit: number,
  ): Promise<{ items: AssentoRegistro[]; total: number }> {
    const filtrados = this.itens.filter(
      (item) =>
        (filtro.fila === undefined || item.fila === filtro.fila) &&
        (filtro.numero === undefined || item.numero === filtro.numero) &&
        (filtro.tipo === undefined || item.tipo === filtro.tipo),
    );
    const inicio = (page - 1) * limit;
    return Promise.resolve({
      items: filtrados.slice(inicio, inicio + limit),
      total: filtrados.length,
    });
  }

  atualizar(
    id: string,
    dados: AlteracaoAssento,
  ): Promise<AssentoRegistro | null> {
    const indice = this.itens.findIndex((item) => item.id === id);
    if (indice < 0 || this.itens[indice].version !== dados.version) {
      return Promise.resolve(null);
    }

    const atual = this.itens[indice];
    const atualizado: AssentoRegistro = {
      ...atual,
      fila: dados.fila ?? atual.fila,
      numero: dados.numero ?? atual.numero,
      tipo: dados.tipo ?? atual.tipo,
      preferencial: dados.preferencial ?? atual.preferencial,
      version: atual.version + 1,
      updatedAt: new Date(),
      ultimoUsuarioId: dados.ultimoUsuarioId,
    };
    this.itens[indice] = atualizado;
    return Promise.resolve(atualizado);
  }
}

class FakeIngressoConsulta implements IngressoConsultaPort {
  public comIngresso = new Set<string>();
  public comIngressoFuturo = new Set<string>();

  buscarAssentosComIngresso(assentoIds: string[]): Promise<Set<string>> {
    return Promise.resolve(
      new Set(assentoIds.filter((id) => this.comIngresso.has(id))),
    );
  }

  buscarAssentosComIngressoFuturo(assentoIds: string[]): Promise<Set<string>> {
    return Promise.resolve(
      new Set(assentoIds.filter((id) => this.comIngressoFuturo.has(id))),
    );
  }

  buscarAssentosComIngressoValidoNoEscopo(): Promise<Set<string>> {
    return Promise.resolve(new Set<string>());
  }
}

class FakeAuditoria implements AuditoriaPort {
  public readonly registros: RegistroAuditoria[] = [];

  registrar(registro: RegistroAuditoria): Promise<void> {
    this.registros.push(registro);
    return Promise.resolve();
  }
}

const criarDto = (identificacao: string, tipo: TipoAssento = 'SIMPLES') => ({
  identificacao,
  tipo,
  preferencial: false,
});

describe('Casos de uso de assento', () => {
  let repositorio: FakeAssentoRepositorio;
  let ingressos: FakeIngressoConsulta;
  let auditoria: FakeAuditoria;
  let cadastrar: CadastrarAssento;
  let previsualizar: PrevisualizarSequencia;
  let cadastrarLote: CadastrarAssentosEmSequencia;
  let alterar: AlterarAssento;

  beforeEach(() => {
    repositorio = new FakeAssentoRepositorio();
    ingressos = new FakeIngressoConsulta();
    auditoria = new FakeAuditoria();
    cadastrar = new CadastrarAssento(repositorio, auditoria);
    previsualizar = new PrevisualizarSequencia(repositorio);
    cadastrarLote = new CadastrarAssentosEmSequencia(
      repositorio,
      previsualizar,
      auditoria,
    );
    alterar = new AlterarAssento(repositorio, ingressos, auditoria);
  });

  describe('CadastrarAssento', () => {
    it('grava o assento e registra auditoria', async () => {
      const assento = await cadastrar.executar(criarDto('C14'), 1);

      expect(assento.fila).toBe('C');
      expect(assento.numero).toBe(14);
      expect(assento.preferencial).toBe(false);
      expect(repositorio.itens).toHaveLength(1);
      expect(auditoria.registros).toHaveLength(1);
      expect(auditoria.registros[0].recursoId).toBe(assento.id);
    });

    it('rejeita identificação já cadastrada', async () => {
      await cadastrar.executar(criarDto('C14'), null);

      await expect(
        cadastrar.executar(criarDto('C14'), null),
      ).rejects.toBeInstanceOf(AssentoJaCadastradoError);
    });
  });

  describe('PrevisualizarSequencia', () => {
    it('devolve a lista sem gravar', async () => {
      const previa = await previsualizar.executar({
        prefixo: 'A',
        inicio: 1,
        fim: 3,
        tipo: 'SIMPLES',
      });

      expect(previa.assentos.map((item) => item.identificacao)).toEqual([
        'A1',
        'A2',
        'A3',
      ]);
      expect(previa.conflitos).toEqual([]);
      expect(repositorio.itens).toHaveLength(0);
    });

    it('lista todas as identificações em conflito', async () => {
      await cadastrar.executar(criarDto('A1'), null);
      await cadastrar.executar(criarDto('A3'), null);

      const previa = await previsualizar.executar({
        prefixo: 'A',
        inicio: 1,
        fim: 3,
        tipo: 'SIMPLES',
      });

      expect(previa.conflitos).toEqual(['A1', 'A3']);
    });
  });

  describe('CadastrarAssentosEmSequencia', () => {
    it('grava o lote inteiro', async () => {
      const criados = await cadastrarLote.executar(
        { prefixo: 'B', inicio: 1, fim: 3, tipo: 'SIMPLES' },
        1,
      );

      expect(criados).toHaveLength(3);
      expect(repositorio.itens).toHaveLength(3);
      expect(auditoria.registros).toHaveLength(3);
    });

    it('não grava nada quando há conflito', async () => {
      await cadastrar.executar(criarDto('B2'), null);

      await expect(
        cadastrarLote.executar(
          { prefixo: 'B', inicio: 1, fim: 3, tipo: 'SIMPLES' },
          null,
        ),
      ).rejects.toBeInstanceOf(SequenciaComConflitosError);

      expect(repositorio.criarEmLoteChamado).toBe(0);
      expect(repositorio.itens).toHaveLength(1);
    });
  });

  describe('AlterarAssento', () => {
    it('altera preferencial e registra valores anterior/novo', async () => {
      const assento = await cadastrar.executar(criarDto('C14'), null);

      const alterado = await alterar.executar(
        assento.id,
        { preferencial: true, version: assento.version },
        2,
      );

      expect(alterado.preferencial).toBe(true);
      expect(alterado.version).toBe(2);
      expect(auditoria.registros.at(-1)).toMatchObject({
        acao: 'ALTERAR',
        valoresAnteriores: { preferencial: false },
        valoresNovos: { preferencial: true },
      });
    });

    it('rejeita alteração de tipo com ingresso futuro', async () => {
      const assento = await cadastrar.executar(criarDto('C14'), null);
      ingressos.comIngressoFuturo.add(assento.id);

      await expect(
        alterar.executar(
          assento.id,
          { tipo: 'DUPLO', version: assento.version },
          null,
        ),
      ).rejects.toBeInstanceOf(AssentoTemIngressoError);
    });

    it('rejeita alteração de identificação com qualquer ingresso', async () => {
      const assento = await cadastrar.executar(criarDto('C14'), null);
      ingressos.comIngresso.add(assento.id);

      await expect(
        alterar.executar(
          assento.id,
          { identificacao: 'C15', version: assento.version },
          null,
        ),
      ).rejects.toBeInstanceOf(AssentoTemIngressoError);
    });

    it('rejeita identificação duplicada', async () => {
      const primeiro = await cadastrar.executar(criarDto('C14'), null);
      await cadastrar.executar(criarDto('C15'), null);

      await expect(
        alterar.executar(
          primeiro.id,
          { identificacao: 'C15', version: primeiro.version },
          null,
        ),
      ).rejects.toBeInstanceOf(AssentoJaCadastradoError);
    });

    it('rejeita versão desatualizada', async () => {
      const assento = await cadastrar.executar(criarDto('C14'), null);

      await expect(
        alterar.executar(
          assento.id,
          { preferencial: true, version: assento.version + 1 },
          null,
        ),
      ).rejects.toBeInstanceOf(VersaoAssentoConflitanteError);
    });
  });
});
