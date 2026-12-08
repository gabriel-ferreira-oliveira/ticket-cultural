import { Injectable } from '@nestjs/common';
import { IsNull } from 'typeorm';
import { TransactionRunner } from '../../../common/crud/transaction-runner';
import type { UsuarioRepositoryPort } from '../../application/ports/usuario-repository.port';
import type { UsuarioAdministracaoRepositorioPort } from '../../application/ports/usuario-administracao-repositorio.port';
import type {
  AtualizarUsuarioInput,
  ConsultaUsuariosInput,
  ListaUsuariosOutput,
  UsuarioAdministradoOutput,
  UsuarioResumoOutput,
} from '../../application/dto/usuario-administrado.output';
import type { Usuario } from '../../domain/entities/usuario.domain';
import { FuncionarioOrmEntity } from '../persistence/entities/funcionario.orm-entity';
import { Pessoa } from '../persistence/entities/pessoa.orm-entity';
import { UsuarioOrmEntity } from '../persistence/entities/usuario.orm-entity';
import { UsuarioMapper } from '../persistence/mappers/usuario.mapper';
import type { PerfilCodigo } from '../../../perfis/domain/perfil-codigo';

@Injectable()
export class TypeOrmUsuarioRepositoryAdapter
  implements UsuarioRepositoryPort, UsuarioAdministracaoRepositorioPort
{
  private readonly mapper = new UsuarioMapper();

  constructor(private readonly transactionRunner: TransactionRunner) {}

  async emailExiste(email: string): Promise<boolean> {
    const manager = this.transactionRunner.getManager();

    const total = await manager
      .getRepository(UsuarioOrmEntity)
      .createQueryBuilder('usuario')
      .withDeleted()
      .where('LOWER(usuario.email) = LOWER(:email)', { email })
      .getCount();

    return total > 0;
  }

  async cpfExiste(cpf: string): Promise<boolean> {
    const manager = this.transactionRunner.getManager();

    const total = await manager
      .getRepository(UsuarioOrmEntity)
      .createQueryBuilder('usuario')
      .withDeleted()
      .innerJoin('usuario.funcionario', 'funcionario')
      .innerJoin('funcionario.pessoa', 'pessoa')
      .where('pessoa.cpf = :cpf', { cpf })
      .getCount();

    return total > 0;
  }

  async telefoneExiste(telefone: string): Promise<boolean> {
    const manager = this.transactionRunner.getManager();

    const total = await manager
      .getRepository(UsuarioOrmEntity)
      .createQueryBuilder('usuario')
      .withDeleted()
      .innerJoin('usuario.funcionario', 'funcionario')
      .innerJoin('funcionario.pessoa', 'pessoa')
      .where('pessoa.telefone = :telefone', { telefone })
      .getCount();

    return total > 0;
  }

  async buscarPorId(
    id: number,
    incluirInativos = false,
  ): Promise<UsuarioAdministradoOutput | null> {
    const query = this.transactionRunner
      .getManager()
      .getRepository(UsuarioOrmEntity)
      .createQueryBuilder('usuario')
      .innerJoinAndSelect('usuario.funcionario', 'funcionario')
      .innerJoinAndSelect('funcionario.pessoa', 'pessoa')
      .where('usuario.id = :id', { id });

    if (incluirInativos) query.withDeleted();
    else query.andWhere('usuario.deletedAt IS NULL');

    const usuario = await query.getOne();
    return usuario ? this.paraOutput(usuario) : null;
  }

  async buscarPorIdComSenha(
    id: number,
  ): Promise<{ id: number; email: string; senhaHash: string } | null> {
    const usuario = await this.transactionRunner
      .getManager()
      .getRepository(UsuarioOrmEntity)
      .createQueryBuilder('usuario')
      .addSelect('usuario.senhaHash')
      .where('usuario.id = :id', { id })
      .andWhere('usuario.deletedAt IS NULL')
      .getOne();

    return usuario
      ? {
          id: usuario.id,
          email: usuario.email,
          senhaHash: usuario.senhaHash,
        }
      : null;
  }

  async redefinirSenhaTemporaria(
    id: number,
    senhaHash: string,
  ): Promise<void> {
    await this.transactionRunner.runInTransaction(async (manager) => {
      const repository = manager.getRepository(UsuarioOrmEntity);
      const resultado = await repository.update(
        { id, deletedAt: IsNull() },
        {
          senhaHash,
          senhaTrocada: false,
          senhaProvisoria: true,
        },
      );

      if (resultado.affected !== 1) {
        throw new Error('Usuário não encontrado durante o reset administrativo');
      }

      await repository.increment({ id }, 'versaoToken', 1);
    });
  }

  async listar(input: ConsultaUsuariosInput): Promise<ListaUsuariosOutput> {
    const query = this.transactionRunner
      .getManager()
      .getRepository(UsuarioOrmEntity)
      .createQueryBuilder('usuario')
      .innerJoinAndSelect('usuario.funcionario', 'funcionario')
      .innerJoinAndSelect('funcionario.pessoa', 'pessoa');

    if (input.ativo === false) {
      query.withDeleted().andWhere('usuario.deletedAt IS NOT NULL');
    } else {
      query.andWhere('usuario.deletedAt IS NULL');
    }
    if (input.busca) {
      const cpfBusca = input.busca.replace(/\D/g, '');
      const buscaCpf = cpfBusca ? ' OR pessoa.cpf LIKE :cpf' : '';
      query.andWhere(
        `(LOWER(pessoa.nome) LIKE :busca OR LOWER(usuario.email) LIKE :busca${buscaCpf})`,
        cpfBusca
          ? {
              busca: `%${input.busca.toLowerCase()}%`,
              cpf: `%${cpfBusca}%`,
            }
          : { busca: `%${input.busca.toLowerCase()}%` },
      );
    }

    const [usuarios, total] = await query
      .orderBy('pessoa.nome', 'ASC')
      .skip((input.pagina - 1) * input.limite)
      .take(input.limite)
      .getManyAndCount();

    return {
      dados: usuarios.map((usuario) => ({
        ...this.paraResumo(usuario),
        ...(input.incluirCpf ? { cpf: usuario.funcionario.pessoa.cpf } : {}),
      })),
      total,
      pagina: input.pagina,
      limite: input.limite,
    };
  }

  async obterPerfil(id: number): Promise<PerfilCodigo | null> {
    const usuario = await this.transactionRunner
      .getManager()
      .getRepository(UsuarioOrmEntity)
      .findOne({ where: { id } });
    if (!usuario || (usuario.idPerfil !== 1 && usuario.idPerfil !== 2)) {
      return null;
    }
    return usuario.idPerfil;
  }

  async emailExisteEmOutroUsuario(
    email: string,
    ignorarId: number,
  ): Promise<boolean> {
    const total = await this.transactionRunner
      .getManager()
      .getRepository(UsuarioOrmEntity)
      .createQueryBuilder('usuario')
      .withDeleted()
      .where('LOWER(usuario.email) = LOWER(:email)', { email })
      .andWhere('usuario.id <> :id', { id: ignorarId })
      .getCount();
    return total > 0;
  }

  async cpfExisteEmOutroUsuario(
    cpf: string,
    ignorarId: number,
  ): Promise<boolean> {
    return this.contarPorPessoa('pessoa.cpf', cpf, ignorarId);
  }

  async telefoneExisteEmOutroUsuario(
    telefone: string,
    ignorarId: number,
  ): Promise<boolean> {
    return this.contarPorPessoa('pessoa.telefone', telefone, ignorarId);
  }

  async atualizar(
    id: number,
    dados: AtualizarUsuarioInput,
  ): Promise<UsuarioAdministradoOutput> {
    return this.transactionRunner.runInTransaction(async (manager) => {
      const usuarioRepo = manager.getRepository(UsuarioOrmEntity);
      const usuario = await usuarioRepo.findOne({
        where: { id },
        relations: { funcionario: { pessoa: true } },
      });
      if (!usuario)
        throw new Error('Usuário não encontrado durante atualização');

      const pessoa = usuario.funcionario.pessoa;
      if (dados.nomeCompleto !== undefined)
        pessoa.nome = dados.nomeCompleto.trim();
      if (dados.cpf !== undefined) pessoa.cpf = dados.cpf;
      if (dados.dataNascimento !== undefined)
        pessoa.dataNascimento = new Date(dados.dataNascimento);
      if (dados.telefone !== undefined) pessoa.telefone = dados.telefone;
      if (dados.cep !== undefined) pessoa.cep = dados.cep;
      if (dados.endereco !== undefined) pessoa.endereco = dados.endereco;
      if (dados.bairro !== undefined) pessoa.bairro = dados.bairro;
      if (dados.email !== undefined) usuario.email = dados.email;
      if (dados.perfil !== undefined) usuario.idPerfil = dados.perfil;

      await manager.getRepository(Pessoa).save(pessoa);
      const salvo = await usuarioRepo.save(usuario);
      return this.paraOutput(salvo);
    });
  }

  async contarAdministradoresAtivos(): Promise<number> {
    return this.transactionRunner
      .getManager()
      .getRepository(UsuarioOrmEntity)
      .createQueryBuilder('usuario')
      .where('usuario.idPerfil = :perfil', { perfil: 2 })
      .andWhere('usuario.deletedAt IS NULL')
      .getCount();
  }

  async desativar(id: number): Promise<void> {
    await this.transactionRunner.runInTransaction(async (manager) => {
      const resultado = await manager
        .getRepository(UsuarioOrmEntity)
        .softDelete(id);
      if (!resultado.affected)
        throw new Error('Usuário não encontrado durante desativação');
    });
  }

  async ativar(id: number): Promise<UsuarioAdministradoOutput> {
    return this.transactionRunner.runInTransaction(async (manager) => {
      const query = manager
        .getRepository(UsuarioOrmEntity)
        .createQueryBuilder('usuario')
        .withDeleted()
        .innerJoinAndSelect('usuario.funcionario', 'funcionario')
        .innerJoinAndSelect('funcionario.pessoa', 'pessoa')
        .where('usuario.id = :id', { id });
      const usuario = await query.getOne();
      if (!usuario) throw new Error('Usuário não encontrado durante ativação');
      usuario.deletedAt = null;
      const salvo = await manager.getRepository(UsuarioOrmEntity).save(usuario);
      return this.paraOutput(salvo);
    });
  }

  async salvar(usuario: Usuario, senhaHash: string): Promise<Usuario> {
    const manager = this.transactionRunner.getManager();

    const pessoaRepo = manager.getRepository(Pessoa);
    const pessoa = await pessoaRepo.save(
      pessoaRepo.create(this.mapper.paraNovaPessoa(usuario)),
    );

    const funcionarioRepo = manager.getRepository(FuncionarioOrmEntity);
    const funcionario = await funcionarioRepo.save(
      funcionarioRepo.create(this.mapper.paraNovoFuncionario(pessoa)),
    );

    const usuarioRepo = manager.getRepository(UsuarioOrmEntity);
    const usuarioOrm = await usuarioRepo.save(
      usuarioRepo.create(
        this.mapper.paraNovoUsuario(usuario, funcionario, senhaHash),
      ),
    );

    usuario.atribuirIdGerado(usuarioOrm.id);
    return usuario;
  }

  private async contarPorPessoa(
    campo: 'pessoa.cpf' | 'pessoa.telefone',
    valor: string,
    ignorarId: number,
  ): Promise<boolean> {
    const total = await this.transactionRunner
      .getManager()
      .getRepository(UsuarioOrmEntity)
      .createQueryBuilder('usuario')
      .withDeleted()
      .innerJoin('usuario.funcionario', 'funcionario')
      .innerJoin('funcionario.pessoa', 'pessoa')
      .where(`${campo} = :valor`, { valor })
      .andWhere('usuario.id <> :id', { id: ignorarId })
      .getCount();
    return total > 0;
  }

  private paraOutput(usuario: UsuarioOrmEntity): UsuarioAdministradoOutput {
    const pessoa = usuario.funcionario.pessoa;
    const perfil = usuario.idPerfil === 2 ? 2 : 1;
    return {
      id: usuario.id,
      nomeCompleto: pessoa.nome,
      email: usuario.email,
      cpf: pessoa.cpf,
      dataNascimento: new Date(pessoa.dataNascimento)
        .toISOString()
        .slice(0, 10),
      telefone: pessoa.telefone,
      cep: pessoa.cep,
      endereco: pessoa.endereco,
      bairro: pessoa.bairro,
      perfil,
      ativo: usuario.deletedAt === null,
      senhaTrocada: usuario.senhaTrocada,
    };
  }

  private paraResumo(usuario: UsuarioOrmEntity): UsuarioResumoOutput {
    const completo = this.paraOutput(usuario);
    return {
      id: completo.id,
      nomeCompleto: completo.nomeCompleto,
      email: completo.email,
      telefone: completo.telefone,
      perfil: completo.perfil,
      ativo: completo.ativo,
    };
  }
}
