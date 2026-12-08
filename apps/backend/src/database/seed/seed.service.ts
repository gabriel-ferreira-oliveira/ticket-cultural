import { Injectable, OnApplicationBootstrap, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { ADMIN_PERFIL_NOME } from '@repo/utils';
import { Perfil } from '../../perfis/entities/perfil.entity';
import { TransactionRunner } from '../../common/crud/transaction-runner';
import { SincronizarCatalogoRoles } from '../../perfis/application/use-cases/sincronizar-catalogo-roles.use-case';
import { Usuario } from '../../users/domain/entities/usuario.domain';
import { validarSenhaForte } from '../../users/domain/validators/usuario.validators';
import { UsuarioMapper } from '../../users/infrastructure/persistence/mappers/usuario.mapper';
import { Pessoa } from '../../users/infrastructure/persistence/entities/pessoa.orm-entity';
import { FuncionarioOrmEntity } from '../../users/infrastructure/persistence/entities/funcionario.orm-entity';
import { UsuarioOrmEntity } from '../../users/infrastructure/persistence/entities/usuario.orm-entity';
import { Organizador } from '../../organizadores/organizador.entity';

@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedService.name);
  private readonly usuarioMapper = new UsuarioMapper();

  constructor(
    private readonly sincronizarCatalogoRoles: SincronizarCatalogoRoles,
    private readonly transactionRunner: TransactionRunner,
    private readonly configService: ConfigService,
  ) {}

  public async onApplicationBootstrap(): Promise<void> {
    await this.seed();
  }

  public async seed(): Promise<void> {
    const adminEmail =
      this.obterConfiguracaoObrigatoria('ADMIN_EMAIL').toLowerCase();
    const adminPassword = this.obterConfiguracaoObrigatoria('ADMIN_PASSWORD');
    validarSenhaForte(adminPassword);

    await this.sincronizarCatalogoRoles.executar();

    await this.transactionRunner.runInTransaction(async (manager) => {
      const organizadorRepo = manager.getRepository(Organizador);
      const secultSigla =
        this.configService.get<string>('SECULT_SIGLA')?.trim().toUpperCase() ||
        'SECULT';
      let secult = await organizadorRepo.findOne({
        where: { sigla: secultSigla },
        withDeleted: true,
      });
      if (!secult) {
        secult = organizadorRepo.create({
          nome:
            this.configService.get<string>('SECULT_NOME')?.trim() ||
            'Secretaria de Estado da Cultura',
          sigla: secultSigla,
          contato:
            this.configService.get<string>('SECULT_CONTATO')?.trim() ||
            '(62) 0000-0000',
          email:
            this.configService
              .get<string>('SECULT_EMAIL')
              ?.trim()
              .toLowerCase() || 'contato@secult.go.gov.br',
          ativo: true,
          deletedAt: null,
        });
        secult = await organizadorRepo.save(secult);
      } else if (secult.deletedAt) {
        secult.ativo = true;
        secult.deletedAt = null;
        await organizadorRepo.save(secult);
      }

      const perfilRepo = manager.getRepository(Perfil);
      const adminPerfil = await perfilRepo.findOne({
        where: { nome: ADMIN_PERFIL_NOME },
      });

      if (!adminPerfil) {
        throw new Error(
          `Perfil "${ADMIN_PERFIL_NOME}" não encontrado após sincronização de roles.`,
        );
      }

      const usuarioRepo = manager.getRepository(UsuarioOrmEntity);
      const existingUser = await usuarioRepo.findOne({
        where: { email: adminEmail },
      });

      if (!existingUser) {
        const administrador = new Usuario({
          id: null,
          nomeCompleto:
            this.configService.get<string>('ADMIN_NOME')?.trim() ||
            'Administrador',
          email: adminEmail,
          cpf: this.obterConfiguracaoObrigatoria('ADMIN_CPF'),
          dataNascimento: new Date(
            this.obterConfiguracaoObrigatoria('ADMIN_DATA_NASCIMENTO'),
          ),
          telefone: this.obterConfiguracaoObrigatoria('ADMIN_TELEFONE'),
          cep: this.obterConfiguracaoObrigatoria('ADMIN_CEP'),
          endereco: this.obterConfiguracaoObrigatoria('ADMIN_ENDERECO'),
          bairro: this.obterConfiguracaoObrigatoria('ADMIN_BAIRRO'),
          perfil: 2,
          ativo: true,
          exigeTrocaSenha: false,
        });

        const senhaHash = await bcrypt.hash(adminPassword, 10);
        const pessoaRepo = manager.getRepository(Pessoa);
        const pessoa = await pessoaRepo.save(
          pessoaRepo.create(this.usuarioMapper.paraNovaPessoa(administrador)),
        );

        const funcionarioRepo = manager.getRepository(FuncionarioOrmEntity);
        const funcionario = await funcionarioRepo.save(
          funcionarioRepo.create(
            this.usuarioMapper.paraNovoFuncionario(pessoa),
          ),
        );

        await usuarioRepo.save(
          usuarioRepo.create(
            this.usuarioMapper.paraNovoUsuario(
              administrador,
              funcionario,
              senhaHash,
            ),
          ),
        );
        this.logger.log('Administrador inicial criado com sucesso.');
      }
    });
  }

  private obterConfiguracaoObrigatoria(chave: string): string {
    const valor = this.configService.get<string>(chave)?.trim();
    if (!valor) {
      throw new Error(`Configuração obrigatória ausente: ${chave}`);
    }
    return valor;
  }
}
