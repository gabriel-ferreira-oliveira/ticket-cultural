import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { AuthenticatedUser } from '../../../common/crud/crud.types';
import { BusinessException } from '../../../common/exceptions/business.exception';
import { DependentesService } from '../../../espectadores/dependentes.service';
import { DependenteEntity } from '../../../espectadores/entities/dependente.entity';
import { EspectadorEntity } from '../../../espectadores/entities/espectador.entity';
import { TipoDeficienciaEntity } from '../../../espectadores/entities/tipo-deficiencia.entity';
import { EspectadoresService } from '../../../espectadores/espectadores.service';
import type {
  CriarDependenteInput,
  CriarEspectadorRapidoInput,
  DependenteResumo,
  EspectadorPort,
  EspectadorResumo,
  NecessidadeOperacional,
} from '../../application/ports/espectador.port';

@Injectable()
export class EspectadorIngressoAdapter implements EspectadorPort {
  private tiposPorId: Map<number, string> | null = null;

  constructor(
    @InjectRepository(EspectadorEntity)
    private readonly espectadores: Repository<EspectadorEntity>,
    @InjectRepository(DependenteEntity)
    private readonly dependentes: Repository<DependenteEntity>,
    @InjectRepository(TipoDeficienciaEntity)
    private readonly tipos: Repository<TipoDeficienciaEntity>,
    private readonly espectadoresService: EspectadoresService,
    private readonly dependentesService: DependentesService,
  ) {}

  async buscarPorCpfOuNome(termo: string): Promise<EspectadorResumo[]> {
    const busca = termo.trim();
    const digitos = busca.replace(/\D/g, '');
    const query = this.espectadores
      .createQueryBuilder('espectador')
      .innerJoinAndSelect('espectador.pessoa', 'pessoa')
      .addSelect('espectador.idTipoDeficiencia')
      .where('espectador.deletedAt IS NULL')
      .orderBy('pessoa.nome', 'ASC')
      .take(20);

    if (busca) {
      query.andWhere(
        "(LOWER(pessoa.nome) LIKE :busca OR LOWER(espectador.email) LIKE :busca OR (length(:cpf) > 0 AND regexp_replace(pessoa.cpf, '[^0-9]', '', 'g') = :cpf))",
        {
          busca: `%${busca.toLowerCase().replace(/[\\%_]/g, '\\$&')}%`,
          cpf: digitos.length === 11 ? digitos : '',
        },
      );
    }

    const itens = await query.getMany();
    return Promise.all(itens.map((item) => this.paraResumo(item)));
  }

  async buscarPorId(id: number): Promise<EspectadorResumo | null> {
    const item = await this.espectadores
      .createQueryBuilder('espectador')
      .innerJoinAndSelect('espectador.pessoa', 'pessoa')
      .addSelect('espectador.idTipoDeficiencia')
      .where('espectador.id = :id', { id })
      .andWhere('espectador.deletedAt IS NULL')
      .getOne();

    return item ? this.paraResumo(item) : null;
  }

  async criarRapido(
    dados: CriarEspectadorRapidoInput,
    solicitante: AuthenticatedUser | null = null,
  ): Promise<EspectadorResumo> {
    const email = dados.email.trim();
    if (!email) {
      throw new BusinessException(
        'E-mail é obrigatório para o cadastro do espectador',
        'TICKET_SPECTATOR_INVALID',
        HttpStatus.UNPROCESSABLE_ENTITY,
        'email',
      );
    }

    const tipoId = await this.tipoIdParaNecessidade(dados.necessidade);
    const criado = await this.espectadoresService.create(
      {
        nome: dados.nome,
        cpf: dados.cpf,
        dataNascimento: this.dataIso(dados.dataNascimento),
        email,
        telefone: dados.telefone,
        cep: dados.cep,
        endereco: dados.endereco,
        bairro: dados.bairro,
        sexo: dados.sexo ?? undefined,
        possuiDeficiencia: tipoId === null ? null : true,
        tipoDeficienciaId: tipoId,
      },
      solicitante,
    );

    const resumo = await this.buscarPorId(criado.id);
    if (!resumo) {
      throw new BusinessException(
        'Espectador não encontrado após o cadastro',
        'TICKET_SPECTATOR_INVALID',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return resumo;
  }

  async adicionarDependente(
    espectadorId: number,
    dados: CriarDependenteInput,
    solicitante: AuthenticatedUser | null = null,
  ): Promise<DependenteResumo> {
    const tipoId = await this.tipoIdParaNecessidade(dados.necessidade);
    const criado = await this.dependentesService.criar(
      espectadorId,
      {
        nomeCompleto: dados.nome,
        dataNascimento: this.dataIso(dados.dataNascimento),
        grauParentesco: dados.grauParentesco,
        possuiDeficiencia: tipoId !== null,
        tipoDeficienciaId: tipoId,
      },
      solicitante,
    );

    return {
      id: criado.id,
      nome: criado.nomeCompleto,
      dataNascimento: new Date(criado.dataNascimento),
      grauParentesco: criado.grauParentesco,
      necessidade: tipoId !== null ? 'FISICA' : null,
    };
  }

  private async paraResumo(
    item: EspectadorEntity,
  ): Promise<EspectadorResumo> {
    const dependentes = await this.dependentes
      .createQueryBuilder('dependente')
      .addSelect([
        'dependente.possuiDeficiencia',
        'dependente.tipoDeficienciaId',
      ])
      .where('dependente.espectadorId = :id', { id: item.id })
      .andWhere('dependente.deletedAt IS NULL')
      .orderBy('dependente.nomeCompleto', 'ASC')
      .getMany();

    return {
      id: item.id,
      nome: item.pessoa.nome,
      cpf: item.pessoa.cpf,
      dataNascimento: new Date(item.pessoa.dataNascimento),
      ativo: item.deletedAt === null,
      necessidade: await this.necessidade(
        item.idTipoDeficiencia != null,
        item.idTipoDeficiencia,
      ),
      dependentes: await Promise.all(
        dependentes.map(async (dependente) => ({
          id: dependente.id,
          nome: dependente.nomeCompleto,
          dataNascimento: new Date(dependente.dataNascimento),
          grauParentesco: dependente.grauParentesco,
          necessidade: await this.necessidade(
            dependente.possuiDeficiencia,
            dependente.tipoDeficienciaId,
          ),
        })),
      ),
    };
  }

  private async necessidade(
    possuiDeficiencia: boolean | null,
    tipoId: number | null,
  ): Promise<NecessidadeOperacional | null> {
    if (!possuiDeficiencia || tipoId == null) {
      return null;
    }

    const normalizada = this.normalizar(await this.descricaoTipo(tipoId));
    if (normalizada.includes('cadeirante')) {
      return 'CADEIRANTE';
    }
    if (normalizada.includes('obesidade')) {
      return 'OBESIDADE';
    }
    if (normalizada.includes('fisica')) {
      return 'FISICA';
    }
    return null;
  }

  /**
   * O catálogo pode ter apenas "Física". Nesse caso, todas as necessidades
   * operacionais são registradas como Física, que habilita cadeirante e
   * assento duplo no ingresso.
   */
  private async tipoIdParaNecessidade(
    necessidade: NecessidadeOperacional | null | undefined,
  ): Promise<number | null> {
    if (!necessidade) {
      return null;
    }

    const tipos = await this.carregarTipos();
    const alvo = this.normalizar(necessidade);
    const fisica = this.normalizar('FISICA');

    for (const [id, descricao] of tipos) {
      const normalizada = this.normalizar(descricao);
      if (normalizada === alvo) {
        return id;
      }
    }
    for (const [id, descricao] of tipos) {
      if (this.normalizar(descricao) === fisica) {
        return id;
      }
    }

    throw new BusinessException(
      'Tipo de deficiência Física não configurado',
      'TICKET_SPECTATOR_INVALID',
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }

  private async descricaoTipo(id: number): Promise<string> {
    const tipos = await this.carregarTipos();
    return tipos.get(id) ?? '';
  }

  private async carregarTipos(): Promise<Map<number, string>> {
    if (this.tiposPorId) {
      return this.tiposPorId;
    }

    const tipos = await this.tipos.find();
    this.tiposPorId = new Map(
      tipos.map((tipo) => [tipo.id, tipo.descricao]),
    );
    return this.tiposPorId;
  }

  private normalizar(valor: string): string {
    return valor
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLowerCase();
  }

  private dataIso(data: Date): string {
    return data.toISOString().slice(0, 10);
  }
}
