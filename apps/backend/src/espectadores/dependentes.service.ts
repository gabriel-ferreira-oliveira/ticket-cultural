import { HttpStatus, Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { PermissionsService } from '../auth/permissions/permissions.service';
import { AuthenticatedUser } from '../common/crud/crud.types';
import { TransactionRunner } from '../common/crud/transaction-runner';
import { BusinessException } from '../common/exceptions/business.exception';
import {
  DependenteValidacaoError,
  validarDataNascimentoDependente,
  validarQuantidadeDependentes,
} from './domain/validators/dependente.validators';
import {
  AtualizarDependenteDto,
  CriarDependenteDto,
} from './dto/dependente.dto';
import { DependenteEntity } from './entities/dependente.entity';
import { EspectadorEntity } from './entities/espectador.entity';
import { TipoDeficienciaEntity } from './entities/tipo-deficiencia.entity';

@Injectable()
export class DependentesService {
  constructor(
    private readonly runner: TransactionRunner,
    private readonly permissoes: PermissionsService,
  ) {}

  async criar(
    espectadorId: string,
    dto: CriarDependenteDto,
    ator: AuthenticatedUser | null,
  ) {
    const autorizado = await this.podeVerDadosSensiveis(ator);
    return this.runner.runInTransaction((manager) =>
      this.criarNaTransacao(manager, espectadorId, dto, autorizado),
    );
  }

  async criarNaTransacao(
    manager: EntityManager,
    espectadorId: string,
    dto: CriarDependenteDto,
    autorizado: boolean,
  ) {
    if (
      typeof dto.nomeCompleto !== 'string' ||
      typeof dto.grauParentesco !== 'string' ||
      typeof dto.dataNascimento !== 'string'
    ) {
      throw new BusinessException(
        'Todos os dados obrigatórios do dependente devem ser informados',
        'DADOS_INVALIDOS',
      );
    }
    this.validarDados(dto);
    if (!dto.possuiDeficiencia && dto.tipoDeficienciaId != null)
      throw new BusinessException(
        'Tipo de deficiência incompatível com a informação prestada',
        'TIPO_DEFICIENCIA_INVALIDO',
      );
    await this.bloquearTitular(manager, espectadorId);
    const repo = manager.getRepository(DependenteEntity);
    this.validarLimite((await repo.count({ where: { espectadorId } })) + 1);
    await this.validarTipo(manager, dto.tipoDeficienciaId);
    const salvo = await repo.save(
      repo.create({
        ...dto,
        nomeCompleto: dto.nomeCompleto.trim(),
        grauParentesco: dto.grauParentesco.trim(),
        espectadorId,
      }),
    );
    return this.paraResposta(salvo, autorizado);
  }

  async listar(espectadorId: string, ator: AuthenticatedUser | null) {
    const autorizado = await this.podeVerDadosSensiveis(ator);
    const manager = this.runner.getManager();
    await this.obterTitular(manager, espectadorId);
    const query = manager
      .getRepository(DependenteEntity)
      .createQueryBuilder('dependente')
      .where('dependente.espectadorId = :espectadorId', { espectadorId })
      .orderBy('dependente.nomeCompleto', 'ASC');
    if (autorizado)
      query.addSelect([
        'dependente.possuiDeficiencia',
        'dependente.tipoDeficienciaId',
      ]);
    return (await query.getMany()).map((item) =>
      this.paraResposta(item, autorizado),
    );
  }

  async atualizar(
    espectadorId: string,
    id: string,
    dto: AtualizarDependenteDto,
    ator: AuthenticatedUser | null,
  ) {
    if (
      Object.entries(dto).some(
        ([chave, valor]) => valor === null && chave !== 'tipoDeficienciaId' && chave !== 'possuiDeficiencia',
      )
    )
      throw new BusinessException(
        'Campos informados não podem ser nulos',
        'DADOS_INVALIDOS',
      );
    const autorizado = await this.podeVerDadosSensiveis(ator);
    if (
      (dto.possuiDeficiencia !== undefined ||
        dto.tipoDeficienciaId !== undefined) &&
      !autorizado
    )
      throw new BusinessException(
        'Sem permissão para alterar dados sensíveis',
        'FORBIDDEN_SENSITIVE_FIELD',
        HttpStatus.FORBIDDEN,
      );
    this.validarDados(dto);
    return this.runner.runInTransaction(async (manager) => {
      await this.bloquearTitular(manager, espectadorId);
      const repo = manager.getRepository(DependenteEntity);
      const existente = await repo.findOne({ where: { id, espectadorId } });
      if (!existente)
        throw new BusinessException(
          'Dependente não encontrado',
          'DEPENDENTE_NAO_ENCONTRADO',
          HttpStatus.NOT_FOUND,
        );
      if (existente.version !== dto.version)
        throw new BusinessException(
          'Registro alterado. Recarregue os dados',
          'OPTIMISTIC_LOCK_CONFLICT',
          HttpStatus.CONFLICT,
        );
      if (dto.tipoDeficienciaId != null) {
        const atual = await repo
          .createQueryBuilder('dependente')
          .addSelect('dependente.possuiDeficiencia')
          .where(
            'dependente.id = :id AND dependente.espectadorId = :espectadorId',
            { id, espectadorId },
          )
          .getOneOrFail();
        if (!(dto.possuiDeficiencia ?? atual.possuiDeficiencia))
          throw new BusinessException(
            'Tipo de deficiência incompatível com a informação prestada',
            'TIPO_DEFICIENCIA_INVALIDO',
          );
        await this.validarTipo(manager, dto.tipoDeficienciaId);
      }
      if ((dto.possuiDeficiencia === false || dto.possuiDeficiencia === null) && dto.tipoDeficienciaId != null)
        throw new BusinessException(
          'Tipo de deficiência incompatível com a informação prestada',
          'TIPO_DEFICIENCIA_INVALIDO',
        );
      const mudancas: Partial<DependenteEntity> = {};
      if (dto.nomeCompleto !== undefined)
        mudancas.nomeCompleto = dto.nomeCompleto.trim();
      if (dto.dataNascimento !== undefined)
        mudancas.dataNascimento = dto.dataNascimento;
      if (dto.grauParentesco !== undefined)
        mudancas.grauParentesco = dto.grauParentesco.trim();
      if (dto.possuiDeficiencia !== undefined)
        mudancas.possuiDeficiencia = dto.possuiDeficiencia;
      if (dto.tipoDeficienciaId !== undefined)
        mudancas.tipoDeficienciaId = dto.tipoDeficienciaId;
      if (dto.possuiDeficiencia === false || dto.possuiDeficiencia === null) mudancas.tipoDeficienciaId = null;
      if (Object.keys(mudancas).length === 0)
        return this.obterResposta(repo, espectadorId, id, autorizado);
      const result = await repo.update(
        { id, espectadorId, version: dto.version },
        mudancas,
      );
      if (!result.affected)
        throw new BusinessException(
          'Registro alterado. Recarregue os dados',
          'OPTIMISTIC_LOCK_CONFLICT',
          HttpStatus.CONFLICT,
        );
      return this.obterResposta(repo, espectadorId, id, autorizado);
    });
  }

  async remover(espectadorId: string, id: string, version: number) {
    return this.runner.runInTransaction(async (manager) => {
      await this.bloquearTitular(manager, espectadorId);
      const repo = manager.getRepository(DependenteEntity);
      const existente = await repo.findOne({ where: { id, espectadorId } });
      if (!existente)
        throw new BusinessException(
          'Dependente não encontrado',
          'DEPENDENTE_NAO_ENCONTRADO',
          HttpStatus.NOT_FOUND,
        );
      const resultado = await repo.update(
        { id, espectadorId, version },
        { deletedAt: new Date() },
      );
      if (!resultado.affected)
        throw new BusinessException(
          'Registro alterado. Recarregue os dados',
          'OPTIMISTIC_LOCK_CONFLICT',
          HttpStatus.CONFLICT,
        );
    });
  }

  private async bloquearTitular(
    manager: EntityManager,
    id: string,
  ): Promise<void> {
    const titular = await manager.findOne(EspectadorEntity, {
      where: { id },
      lock: { mode: 'pessimistic_write' },
    });
    if (!titular)
      throw new BusinessException(
        'Espectador não encontrado',
        'ESPECTADOR_NAO_ENCONTRADO',
        HttpStatus.NOT_FOUND,
      );
  }

  private async obterTitular(
    manager: EntityManager,
    id: string,
  ): Promise<void> {
    const titular = await manager.findOne(EspectadorEntity, { where: { id } });
    if (!titular)
      throw new BusinessException(
        'Espectador não encontrado',
        'ESPECTADOR_NAO_ENCONTRADO',
        HttpStatus.NOT_FOUND,
      );
  }

  private async podeVerDadosSensiveis(
    ator: AuthenticatedUser | null,
  ): Promise<boolean> {
    return (
      ator !== null &&
      (await this.permissoes.getEffectiveRoles(ator.id)).has(
        'global:dados-sensiveis',
      )
    );
  }

  async listarTipos() {
    return this.runner
      .getManager()
      .getRepository(TipoDeficienciaEntity)
      .find({ order: { descricao: 'ASC' } });
  }

  private async validarTipo(
    manager: EntityManager,
    id: number | null | undefined,
  ): Promise<void> {
    if (id == null) return;
    if (!(await manager.getRepository(TipoDeficienciaEntity).existsBy({ id })))
      throw new BusinessException(
        'Tipo de deficiência não encontrado',
        'TIPO_DEFICIENCIA_INVALIDO',
      );
  }

  private validarDados(dto: Partial<CriarDependenteDto>): void {
    if (dto.nomeCompleto !== undefined && !dto.nomeCompleto.trim())
      throw new BusinessException('Nome é obrigatório', 'DADOS_INVALIDOS');
    if (dto.grauParentesco !== undefined && !dto.grauParentesco.trim())
      throw new BusinessException(
        'Parentesco é obrigatório',
        'DADOS_INVALIDOS',
      );
    try {
      if (dto.dataNascimento !== undefined)
        validarDataNascimentoDependente(dto.dataNascimento);
    } catch (erro) {
      this.mapearErro(erro);
    }
  }

  private validarLimite(total: number): void {
    try {
      validarQuantidadeDependentes(total);
    } catch (erro) {
      this.mapearErro(erro);
    }
  }

  private mapearErro(erro: unknown): never {
    if (erro instanceof DependenteValidacaoError)
      throw new BusinessException(
        erro.message,
        erro.codigo,
        HttpStatus.BAD_REQUEST,
      );
    throw erro;
  }

  private async obterResposta(
    repo: import('typeorm').Repository<DependenteEntity>,
    espectadorId: string,
    id: string,
    autorizado: boolean,
  ) {
    const query = repo
      .createQueryBuilder('dependente')
      .where(
        'dependente.id = :id AND dependente.espectadorId = :espectadorId',
        { id, espectadorId },
      );
    if (autorizado)
      query.addSelect([
        'dependente.possuiDeficiencia',
        'dependente.tipoDeficienciaId',
      ]);
    const item = await query.getOneOrFail();
    return this.paraResposta(item, autorizado);
  }

  private paraResposta(item: DependenteEntity, autorizado: boolean) {
    return {
      id: item.id,
      espectadorId: item.espectadorId,
      nomeCompleto: item.nomeCompleto,
      dataNascimento: item.dataNascimento,
      grauParentesco: item.grauParentesco,
      version: item.version,
      ...(autorizado
        ? {
            possuiDeficiencia: item.possuiDeficiencia,
            tipoDeficienciaId: item.tipoDeficienciaId ?? null,
          }
        : {}),
    };
  }
}
