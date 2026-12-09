import { DataSource } from 'typeorm';
import { Assento } from '../../../assentos/entities/assento.entity';
import { BloqueioAssento } from '../../../assentos/entities/bloqueio-assento.entity';
import { postgresTestOptions } from '../../../database/testing/postgres-test-data-source';
import { DependenteEntity } from '../../../espectadores/entities/dependente.entity';
import { EspectadorEntity } from '../../../espectadores/entities/espectador.entity';
import { TipoDeficienciaEntity } from '../../../espectadores/entities/tipo-deficiencia.entity';
import { Evento } from '../../../evento/entities/evento.entity';
import { IngressoAssento } from '../../../ingressos/entities/ingresso-assento.entity';
import { IngressoDependente } from '../../../ingressos/entities/ingresso-dependente.entity';
import { Ingresso } from '../../../ingressos/entities/ingresso.entity';
import { Organizador } from '../../../organizadores/organizador.entity';
import { Pessoa } from '../../../users/infrastructure/persistence/entities/pessoa.orm-entity';
import { TypeOrmDashboardDataAdapter } from './typeorm-dashboard-data.adapter';

const ENTITIES = [
  Organizador,
  Evento,
  Assento,
  BloqueioAssento,
  Pessoa,
  TipoDeficienciaEntity,
  EspectadorEntity,
  DependenteEntity,
  Ingresso,
  IngressoDependente,
  IngressoAssento,
];

describe('TypeOrmDashboardDataAdapter (PostgreSQL integration)', () => {
  let dataSource: DataSource;
  let adapter: TypeOrmDashboardDataAdapter;

  beforeEach(async () => {
    dataSource = new DataSource(postgresTestOptions(ENTITIES));
    await dataSource.initialize();
    adapter = new TypeOrmDashboardDataAdapter(dataSource);
  });

  afterEach(async () => {
    if (dataSource?.isInitialized) {
      await dataSource.destroy();
    }
  });

  it('consolida eventos, assentos, bloqueios, ingressos, dependentes, soft-delete e retenção reais', async () => {
    const organizadorRepo = dataSource.getRepository(Organizador);
    const eventoRepo = dataSource.getRepository(Evento);
    const assentoRepo = dataSource.getRepository(Assento);
    const bloqueioRepo = dataSource.getRepository(BloqueioAssento);
    const pessoaRepo = dataSource.getRepository(Pessoa);
    const tipoDefRepo = dataSource.getRepository(TipoDeficienciaEntity);
    const espectadorRepo = dataSource.getRepository(EspectadorEntity);
    const dependenteRepo = dataSource.getRepository(DependenteEntity);
    const ingressoRepo = dataSource.getRepository(Ingresso);
    const ingressoDepRepo = dataSource.getRepository(IngressoDependente);
    const ingressoAssentoRepo = dataSource.getRepository(IngressoAssento);

    const secult = await organizadorRepo.save(
      organizadorRepo.create({
        nome: 'Secretaria de Estado da Cultura',
        sigla: 'SECULT',
        contato: '(62) 3201-0000',
        email: 'contato@secult.go.gov.br',
        ativo: true,
      }),
    );

    const evento1 = await eventoRepo.save(
      eventoRepo.create({
        titulo: 'Concerto de Outubro',
        descricao: 'Apresentação de câmara',
        antecedencia_emissao_hora: 24,
        tempo_tolerancia: 30,
        status: 'Concluído',
        data_horario_inicio: new Date('2026-10-15T22:00:00Z'),
        data_horario_fim: new Date('2026-10-16T00:00:00Z'),
        organizador: secult,
      }),
    );

    const evento2 = await eventoRepo.save(
      eventoRepo.create({
        titulo: 'Sarau de Novembro',
        descricao: 'Retorno de público',
        antecedencia_emissao_hora: 24,
        tempo_tolerancia: 30,
        status: 'Concluído',
        data_horario_inicio: new Date('2026-11-15T22:00:00Z'),
        data_horario_fim: new Date('2026-11-16T00:00:00Z'),
        organizador: secult,
      }),
    );

    // Evento cancelado deve ser ignorado (RN-04)
    const eventoCancelado = await eventoRepo.save(
      eventoRepo.create({
        titulo: 'Peça Cancelada',
        descricao: 'Não entra no painel',
        antecedencia_emissao_hora: 24,
        tempo_tolerancia: 30,
        status: 'Cancelado',
        data_horario_inicio: new Date('2026-10-20T22:00:00Z'),
        data_horario_fim: new Date('2026-10-21T00:00:00Z'),
        organizador: secult,
      }),
    );
    await eventoRepo
      .createQueryBuilder()
      .update(Evento)
      .set({ status: 'Cancelado' })
      .where('id = :id', { id: eventoCancelado.id })
      .execute();

    const [a1, a2, a3, a4, a5] = await assentoRepo.save([
      assentoRepo.create({ fila: 'A', numero: 1, tipo: 'SIMPLES' }),
      assentoRepo.create({ fila: 'A', numero: 2, tipo: 'SIMPLES' }),
      assentoRepo.create({ fila: 'A', numero: 3, tipo: 'SIMPLES' }),
      assentoRepo.create({ fila: 'B', numero: 1, tipo: 'DUPLO' }),
      assentoRepo.create({ fila: 'C', numero: 1, tipo: 'CADEIRANTE' }),
    ]);

    // Bloqueio global em a3 + bloqueio específico do evento1 também em a3 (não deve duplicar)
    // + bloqueio global posterior em a1 (já ocupado no evento1; não deve subtrair da capacidade líquida do evento1)
    await bloqueioRepo.save([
      bloqueioRepo.create({
        assentoId: a3.id,
        eventoId: null,
        motivo: 'MANUTENCAO',
        abrangencia: 'TODOS',
        observacao: 'Cadeira quebrada',
        usuarioId: 1,
        bloqueadoEm: new Date('2026-10-01T10:00:00Z'),
        desbloqueadoEm: null,
        usuarioDesbloqueioId: null,
      }),
      bloqueioRepo.create({
        assentoId: a3.id,
        eventoId: evento1.id,
        motivo: 'RESERVA',
        abrangencia: 'EVENTO',
        observacao: 'Reserva',
        usuarioId: 1,
        bloqueadoEm: new Date('2026-10-02T10:00:00Z'),
        desbloqueadoEm: null,
        usuarioDesbloqueioId: null,
      }),
      bloqueioRepo.create({
        assentoId: a1.id,
        eventoId: null,
        motivo: 'MANUTENCAO',
        abrangencia: 'TODOS',
        observacao: 'Bloqueio criado após o evento 1',
        usuarioId: 1,
        bloqueadoEm: new Date('2026-10-20T10:00:00Z'),
        desbloqueadoEm: null,
        usuarioDesbloqueioId: null,
      }),
    ]);

    const [defVisual, defFisica] = await tipoDefRepo.save([
      tipoDefRepo.create({ descricao: 'Visual' }),
      tipoDefRepo.create({ descricao: 'Física' }),
    ]);

    const pessoa1 = await pessoaRepo.save(
      pessoaRepo.create({
        nome: 'Ana Silva',
        dataNascimento: new Date('1990-05-10'),
        cpf: '11122233344',
        cep: '74000000',
        telefone: '62999990001',
        endereco: 'Rua 1',
        bairro: 'Centro',
        sexo: 'F',
      }),
    );

    const espectador1 = await espectadorRepo.save(
      espectadorRepo.create({
        idPessoa: pessoa1.id,
        email: 'ana@example.test',
        possuiDeficiencia: true,
        idTipoDeficiencia: defVisual.id,
      }),
    );

    const dependente1 = await dependenteRepo.save(
      dependenteRepo.create({
        espectadorId: espectador1.id,
        nomeCompleto: 'Lucas Silva',
        dataNascimento: '2016-04-01',
        grauParentesco: 'Filho',
        possuiDeficiencia: true,
        tipoDeficienciaId: defFisica.id,
      }),
    );

    // Ingresso válido no evento 1 (titular + dependente = 2 assentos válidos)
    const ing1 = await ingressoRepo.save(
      ingressoRepo.create({
        eventoId: evento1.id,
        eventoTitulo: evento1.titulo,
        eventoInicio: evento1.data_horario_inicio,
        eventoFim: evento1.data_horario_fim,
        espectadorId: espectador1.id,
        titularNome: pessoa1.nome,
        titularCpf: pessoa1.cpf,
        numero: '2026-000001',
        status: 'VALIDO',
        emitidoEm: new Date('2026-10-15T18:00:00Z'),
        canceladoEm: null,
        usuarioEmissorId: 1,
        usuarioCancelamentoId: null,
        motivoCancelamento: null,
        viasImpressas: 1,
        ingressoOrigemId: null,
      }),
    );

    const ingDep1 = await ingressoDepRepo.save(
      ingressoDepRepo.create({
        ingressoId: ing1.id,
        dependenteId: dependente1.id,
        dependenteNome: dependente1.nomeCompleto,
        grauParentesco: dependente1.grauParentesco,
      }),
    );

    await ingressoAssentoRepo.save([
      ingressoAssentoRepo.create({
        ingressoId: ing1.id,
        eventoId: evento1.id,
        assentoId: a1.id,
        assentoIdentificacao: 'A1',
        assentoTipo: 'SIMPLES',
        ingressoDependenteId: null,
        status: 'VALIDO',
      }),
      ingressoAssentoRepo.create({
        ingressoId: ing1.id,
        eventoId: evento1.id,
        assentoId: a5.id,
        assentoIdentificacao: 'C1',
        assentoTipo: 'CADEIRANTE',
        ingressoDependenteId: ingDep1.id,
        status: 'VALIDO',
      }),
    ]);

    // Ingresso cancelado no evento 1 (conta em issuedTickets, não em validTickets)
    const ingCancelado = await ingressoRepo.save(
      ingressoRepo.create({
        eventoId: evento1.id,
        eventoTitulo: evento1.titulo,
        eventoInicio: evento1.data_horario_inicio,
        eventoFim: evento1.data_horario_fim,
        espectadorId: espectador1.id,
        titularNome: pessoa1.nome,
        titularCpf: pessoa1.cpf,
        numero: '2026-000002',
        status: 'CANCELADO',
        emitidoEm: new Date('2026-10-15T17:00:00Z'),
        canceladoEm: new Date('2026-10-15T17:30:00Z'),
        usuarioEmissorId: 1,
        usuarioCancelamentoId: 1,
        motivoCancelamento: 'Desistência',
        viasImpressas: 1,
        ingressoOrigemId: null,
      }),
    );

    await ingressoAssentoRepo.save(
      ingressoAssentoRepo.create({
        ingressoId: ingCancelado.id,
        eventoId: evento1.id,
        assentoId: a2.id,
        assentoIdentificacao: 'A2',
        assentoTipo: 'SIMPLES',
        ingressoDependenteId: null,
        status: 'CANCELADO',
      }),
    );

    // Retorno da titular no evento 2 (fora do período de outubro, entra em retentionHistory)
    const ing2 = await ingressoRepo.save(
      ingressoRepo.create({
        eventoId: evento2.id,
        eventoTitulo: evento2.titulo,
        eventoInicio: evento2.data_horario_inicio,
        eventoFim: evento2.data_horario_fim,
        espectadorId: espectador1.id,
        titularNome: pessoa1.nome,
        titularCpf: pessoa1.cpf,
        numero: '2026-000003',
        status: 'VALIDO',
        emitidoEm: new Date('2026-11-15T18:00:00Z'),
        canceladoEm: null,
        usuarioEmissorId: 1,
        usuarioCancelamentoId: null,
        motivoCancelamento: null,
        viasImpressas: 1,
        ingressoOrigemId: null,
      }),
    );

    await ingressoAssentoRepo.save(
      ingressoAssentoRepo.create({
        ingressoId: ing2.id,
        eventoId: evento2.id,
        assentoId: a4.id,
        assentoIdentificacao: 'B1',
        assentoTipo: 'DUPLO',
        ingressoDependenteId: null,
        status: 'VALIDO',
      }),
    );

    const snapshot = await adapter.loadSnapshot({
      range: { start: '2026-10-01', end: '2026-10-31' },
    });

    expect(snapshot.events).toHaveLength(1);
    expect(snapshot.events[0]).toMatchObject({
      id: evento1.id,
      name: 'Concerto de Outubro',
      categoryId: secult.id,
      categoryName: 'Secretaria de Estado da Cultura',
      totalSeats: 5,
      blockedSeats: 1,
      issuedTickets: 3,
      validTickets: 2,
      seatFacts: [
        { type: 'SIMPLES', registered: 3, occupied: 1, blocked: 1 },
        { type: 'DUPLO', registered: 1, occupied: 0, blocked: 0 },
        { type: 'CADEIRANTE', registered: 1, occupied: 1, blocked: 0 },
      ],
    });

    expect(snapshot.attendances).toHaveLength(2);
    expect(snapshot.attendances).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          attendeeId: `espectador:${espectador1.id}`,
          eventId: evento1.id,
          ageAtEvent: 36,
          neighborhood: 'Centro',
          postalCode: '74000000',
          disabilityTypes: ['VISUAL'],
        }),
        expect.objectContaining({
          attendeeId: `dependente:${dependente1.id}`,
          eventId: evento1.id,
          ageAtEvent: 10,
          neighborhood: 'Centro',
          postalCode: '74000000',
          disabilityTypes: ['MOBILIDADE_REDUZIDA'],
        }),
      ]),
    );

    // retentionHistory inclui evento 2 fora do range de outubro para a titular
    expect(snapshot.retentionHistory).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          personId: `espectador:${espectador1.id}`,
          eventId: evento1.id,
        }),
        expect.objectContaining({
          personId: `espectador:${espectador1.id}`,
          eventId: evento2.id,
        }),
        expect.objectContaining({
          personId: `dependente:${dependente1.id}`,
          eventId: evento1.id,
        }),
      ]),
    );
  });
});
