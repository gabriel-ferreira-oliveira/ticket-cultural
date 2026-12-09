import { HttpStatus, Injectable } from '@nestjs/common';
import { DeepPartial } from 'typeorm';
import { CrudDeps, CrudService } from '../common/crud/crud.service';
import { CrudContext } from '../common/crud/crud.types';
import { BusinessException } from '../common/exceptions/business.exception';
import { ViaCepService } from '../common/cep/viacep.service';
import { DependentesService } from './dependentes.service';
import { Pessoa } from '../users/infrastructure/persistence/entities/pessoa.orm-entity';
import { DependenteEntity } from './entities/dependente.entity';
import { EspectadorEntity } from './entities/espectador.entity';
import { TipoDeficienciaEntity } from './entities/tipo-deficiencia.entity';
import { AuthenticatedUser, CrudId } from '../common/crud/crud.types';
import {
  AtualizarEspectadorDto,
  CriarEspectadorDto,
} from './dto/espectador.dto';
import { espectadorCrudConfig } from './espectador.config';
import {
  EspectadorValidacaoError,
  normalizarCep,
  normalizarCpf,
  normalizarEmail,
  normalizarTelefone,
} from './domain/validators/espectador.validators';

export interface DependenteResumo {
  id: number;
  nomeCompleto: string;
  grauParentesco: string;
  dataNascimento: string;
}

@Injectable()
export class EspectadoresService extends CrudService<
  EspectadorEntity,
  CriarEspectadorDto,
  AtualizarEspectadorDto
> {
  constructor(
    deps: CrudDeps,
    private readonly cepService: ViaCepService,
    private readonly dependentes: DependentesService,
  ) {
    super(deps, espectadorCrudConfig);
    this.addBeforeHook('create', (ctx) => this.prepararCriacao(ctx));
    this.addBeforeHook('update', (ctx) => this.prepararEdicao(ctx));
    this.addAfterHook('create', (entity, ctx) =>
      this.criarDependentes(entity, ctx),
    );
  }

  private async criarDependentes(
    entity: EspectadorEntity,
    ctx: CrudContext<EspectadorEntity, CriarEspectadorDto>,
  ): Promise<void> {
    for (const dependente of ctx.input.dependentes ?? []) {
      await this.dependentes.criarNaTransacao(
        ctx.manager,
        entity.id,
        dependente,
        ctx.userRoles.has('global:dados-sensiveis'),
      );
    }
  }

  protected mapInputToEntity(
    input: CriarEspectadorDto | AtualizarEspectadorDto,
  ): DeepPartial<EspectadorEntity> {
    return {
      ...(input.email !== undefined ? { email: input.email } : {}),
      ...(input.idPessoa !== undefined ? { idPessoa: input.idPessoa } : {}),
      ...(input.possuiDeficiencia !== undefined ? { possuiDeficiencia: input.possuiDeficiencia } : {}),
      ...(input.tipoDeficienciaId !== undefined ? { idTipoDeficiencia: input.tipoDeficienciaId } : {}),
    };
  }

  public async findOne(id: CrudId, user: AuthenticatedUser | null): Promise<EspectadorEntity> {
    const entity = await super.findOne(id, user);
    const roles = user ? await this.deps.permissions.getEffectiveRoles(user.id) : new Set<string>();
    if (roles.has('global:dados-sensiveis')) {
      const dados = await this.deps.runner.getManager().getRepository(EspectadorEntity)
        .createQueryBuilder('espectador')
        .addSelect(['espectador.possuiDeficiencia', 'espectador.idTipoDeficiencia'])
        .where('espectador.id = :id', { id }).getOneOrFail();
      entity.possuiDeficiencia = dados.possuiDeficiencia;
      entity.idTipoDeficiencia = dados.idTipoDeficiencia;
    }
    return entity;
  }

  private async validarDeficiencia(
    ctx: CrudContext<EspectadorEntity, CriarEspectadorDto | AtualizarEspectadorDto>,
  ): Promise<void> {
    const dados = ctx.input;
    if (ctx.operation === 'update' && (dados.possuiDeficiencia !== undefined || dados.tipoDeficienciaId !== undefined) && !ctx.userRoles.has('global:dados-sensiveis'))
      throw new BusinessException('Sem permissão para alterar dados sensíveis', 'FORBIDDEN_SENSITIVE_FIELD', HttpStatus.FORBIDDEN);
    if ((dados.possuiDeficiencia === false || dados.possuiDeficiencia === null || (ctx.operation === 'create' && dados.possuiDeficiencia === undefined)) && dados.tipoDeficienciaId != null)
      throw new BusinessException('Tipo de deficiência incompatível com a informação prestada', 'TIPO_DEFICIENCIA_INVALIDO');
    if (dados.tipoDeficienciaId != null) {
      if (dados.possuiDeficiencia === undefined && ctx.operation === 'update') {
        const atual = await ctx.manager.getRepository(EspectadorEntity).createQueryBuilder('espectador')
          .addSelect('espectador.possuiDeficiencia').where('espectador.id = :id', { id: ctx.id }).getOneOrFail();
        if (!atual.possuiDeficiencia) throw new BusinessException('Tipo de deficiência incompatível com a informação prestada', 'TIPO_DEFICIENCIA_INVALIDO');
      }
      if (!(await ctx.manager.getRepository(TipoDeficienciaEntity).existsBy({ id: dados.tipoDeficienciaId })))
        throw new BusinessException('Tipo de deficiência não encontrado', 'TIPO_DEFICIENCIA_INVALIDO');
    }
    if (dados.possuiDeficiencia === false || dados.possuiDeficiencia === null) dados.tipoDeficienciaId = null;
  }

  private async validarUnicidade(
    ctx: CrudContext<
      EspectadorEntity,
      CriarEspectadorDto | AtualizarEspectadorDto
    >,
    cpf: string | undefined,
    email: string | undefined,
  ): Promise<void> {
    if (cpf !== undefined) {
      const query = ctx.manager
        .getRepository(Pessoa)
        .createQueryBuilder('pessoa')
        .where("regexp_replace(pessoa.cpf, '[^0-9]', '', 'g') = :cpf", { cpf });
      if (ctx.existing)
        query.andWhere('pessoa.id <> :id', { id: ctx.existing.idPessoa });
      if (await query.getCount())
        throw new BusinessException(
          'CPF já cadastrado',
          'CPF_DUPLICADO',
          HttpStatus.CONFLICT,
          'cpf',
        );
    }
    if (email !== undefined) {
      const query = ctx.manager
        .getRepository(EspectadorEntity)
        .createQueryBuilder('espectador')
        .withDeleted()
        .where('LOWER(espectador.email) = LOWER(:email)', { email });
      if (ctx.existing)
        query.andWhere('espectador.id <> :id', { id: ctx.existing.id });
      if (await query.getCount())
        throw new BusinessException(
          'E-mail já cadastrado',
          'EMAIL_DUPLICADO',
          HttpStatus.CONFLICT,
          'email',
        );
    }
  }

  private async prepararCriacao(
    ctx: CrudContext<EspectadorEntity, CriarEspectadorDto>,
  ): Promise<void> {
    const dados = ctx.input;
    this.validarNulos(dados);
    await this.validarDeficiencia(ctx);
    try {
      dados.cpf = normalizarCpf(dados.cpf);
      dados.email = normalizarEmail(dados.email);
      dados.telefone = normalizarTelefone(dados.telefone);
      dados.cep = normalizarCep(dados.cep);
    } catch (error) {
      this.mapearErro(error);
    }
    await this.validarUnicidade(ctx, dados.cpf, dados.email);
    const endereco = await this.cepService.consultar(dados.cep);
    const logradouro = (dados.endereco || endereco.endereco).trim();
    const bairro = (dados.bairro || endereco.bairro).trim();
    if (!logradouro || !bairro || !dados.nome.trim())
      throw new BusinessException(
        'Nome, endereço e bairro são obrigatórios',
        'DADOS_INVALIDOS',
      );
    const repo = ctx.manager.getRepository(Pessoa);
    const pessoa = await repo.save(
      repo.create({
        nome: dados.nome.trim(),
        cpf: dados.cpf,
        dataNascimento: new Date(dados.dataNascimento),
        telefone: dados.telefone,
        cep: dados.cep,
        endereco: logradouro,
        bairro,
        sexo: dados.sexo ?? null,
      }),
    );
    dados.idPessoa = pessoa.id;
  }

  private async prepararEdicao(
    ctx: CrudContext<EspectadorEntity, AtualizarEspectadorDto>,
  ): Promise<void> {
    const dados = ctx.input;
    this.validarNulos(dados);
    await this.validarDeficiencia(ctx);
    try {
      if (dados.cpf !== undefined) dados.cpf = normalizarCpf(dados.cpf);
      if (dados.email !== undefined) dados.email = normalizarEmail(dados.email);
      if (dados.telefone !== undefined)
        dados.telefone = normalizarTelefone(dados.telefone);
      if (dados.cep !== undefined) dados.cep = normalizarCep(dados.cep);
    } catch (error) {
      this.mapearErro(error);
    }
    const repo = ctx.manager.getRepository(Pessoa);
    const pessoa = await repo.findOneByOrFail({ id: ctx.existing!.idPessoa });
    if (
      dados.cpf !== undefined &&
      dados.cpf !== normalizarCpf(pessoa.cpf) &&
      !ctx.userRoles.has('global:dados-sensiveis')
    ) {
      throw new BusinessException(
        'Somente Administrador pode alterar CPF',
        'CPF_RESTRITO',
        HttpStatus.FORBIDDEN,
      );
    }
    await this.validarUnicidade(ctx, dados.cpf, dados.email);
    if (dados.cep !== undefined && dados.cep !== normalizarCep(pessoa.cep)) {
      const endereco = await this.cepService.consultar(dados.cep);
      dados.endereco ??= endereco.endereco || pessoa.endereco;
      dados.bairro ??= endereco.bairro || pessoa.bairro;
    }
    if (dados.nome !== undefined) pessoa.nome = dados.nome.trim();
    if (dados.cpf !== undefined) pessoa.cpf = dados.cpf;
    if (dados.dataNascimento !== undefined)
      pessoa.dataNascimento = new Date(dados.dataNascimento);
    if (dados.telefone !== undefined) pessoa.telefone = dados.telefone;
    if (dados.cep !== undefined) pessoa.cep = dados.cep;
    if (dados.endereco !== undefined) pessoa.endereco = dados.endereco.trim();
    if (dados.bairro !== undefined) pessoa.bairro = dados.bairro.trim();
    if (dados.sexo !== undefined) pessoa.sexo = dados.sexo;
    if (!pessoa.nome || !pessoa.endereco || !pessoa.bairro)
      throw new BusinessException(
        'Nome, endereço e bairro são obrigatórios',
        'DADOS_INVALIDOS',
      );
    await repo.save(pessoa);
  }

  private mapearErro(erro: unknown): never {
    if (erro instanceof EspectadorValidacaoError)
      throw new BusinessException(
        erro.message,
        erro.codigo,
        HttpStatus.BAD_REQUEST,
      );
    throw erro;
  }

  private validarNulos(dados: object): void {
    if (Object.entries(dados).some(([chave, valor]) => valor === null && chave !== 'tipoDeficienciaId' && chave !== 'possuiDeficiencia')) {
      throw new BusinessException(
        'Os campos informados não podem ser nulos',
        'DADOS_INVALIDOS',
      );
    }
  }

  async pesquisar(termo: string, page: number, limit: number) {
    const busca = termo.trim();
    if (!busca)
      throw new BusinessException(
        'Informe CPF, nome ou e-mail',
        'BUSCA_INVALIDA',
      );
    const cpf = busca.replace(/[.\-]/g, '');
    const query = this.deps.runner
      .getManager()
      .getRepository(EspectadorEntity)
      .createQueryBuilder('espectador')
      .innerJoinAndSelect('espectador.pessoa', 'pessoa')
      .where('espectador.deletedAt IS NULL')
      .andWhere(
        "(LOWER(pessoa.nome) LIKE :busca OR LOWER(espectador.email) LIKE :busca OR regexp_replace(pessoa.cpf, '[^0-9]', '', 'g') = :cpf)",
        {
          busca: `%${busca.toLowerCase().replace(/[\\%_]/g, '\\$&')}%`,
          cpf: /^\d{11}$/.test(cpf) ? cpf : '',
        },
      );
    const [items, total] = await query
      .orderBy('pessoa.nome', 'ASC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();
    const dependentesPorEspectador = await this.carregarDependentesPorEspectador(
      items.map((item) => item.id),
    );
    return {
      dados: items.map((item) =>
        this.resumo(item, dependentesPorEspectador.get(item.id) ?? []),
      ),
      total,
      pagina: page,
      limite: limit,
    };
  }

  async listar(page: number, limit: number) {
    const [items, total] = await this.deps.runner
      .getManager()
      .getRepository(EspectadorEntity)
      .createQueryBuilder('espectador')
      .innerJoinAndSelect('espectador.pessoa', 'pessoa')
      .where('espectador.deletedAt IS NULL')
      .orderBy('pessoa.nome', 'ASC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();
    const dependentesPorEspectador = await this.carregarDependentesPorEspectador(
      items.map((item) => item.id),
    );
    return {
      dados: items.map((item) =>
        this.resumo(item, dependentesPorEspectador.get(item.id) ?? []),
      ),
      total,
      pagina: page,
      limite: limit,
    };
  }

  private async carregarDependentesPorEspectador(
    espectadorIds: number[],
  ): Promise<Map<number, DependenteResumo[]>> {
    const mapa = new Map<number, DependenteResumo[]>();
    if (espectadorIds.length === 0) {
      return mapa;
    }

    const dependentes = await this.deps.runner
      .getManager()
      .getRepository(DependenteEntity)
      .createQueryBuilder('dependente')
      .select([
        'dependente.id',
        'dependente.espectadorId',
        'dependente.nomeCompleto',
        'dependente.grauParentesco',
        'dependente.dataNascimento',
      ])
      .where('dependente.espectadorId IN (:...ids)', { ids: espectadorIds })
      .andWhere('dependente.deletedAt IS NULL')
      .orderBy('dependente.nomeCompleto', 'ASC')
      .getMany();

    for (const dep of dependentes) {
      const lista = mapa.get(dep.espectadorId) ?? [];
      lista.push({
        id: dep.id,
        nomeCompleto: dep.nomeCompleto,
        grauParentesco: dep.grauParentesco,
        dataNascimento: dep.dataNascimento,
      });
      mapa.set(dep.espectadorId, lista);
    }

    return mapa;
  }

  private resumo(item: EspectadorEntity, dependentes: DependenteResumo[]) {
    const cpf = item.pessoa.cpf.replace(/\D/g, '');
    return {
      id: item.id,
      nome: item.pessoa.nome,
      email: item.email,
      cpf: `***.***.***-${cpf.slice(-2)}`,
      telefone: item.pessoa.telefone,
      dataNascimento: item.pessoa.dataNascimento,
      bairro: item.pessoa.bairro,
      version: item.version,
      dependentes,
    };
  }
}
