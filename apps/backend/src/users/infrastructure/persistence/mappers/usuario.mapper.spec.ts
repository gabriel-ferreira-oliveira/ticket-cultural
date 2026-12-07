import { Usuario } from '../../../domain/entities/usuario.domain';
import { FuncionarioOrmEntity } from '../entities/funcionario.orm-entity';
import { UsuarioMapper } from './usuario.mapper';

describe('UsuarioMapper', () => {
  it.each([
    [true, false],
    [false, true],
  ])(
    'mapeia exigeTrocaSenha=%s para senhaTrocada=%s',
    (exigeTrocaSenha, senhaTrocada) => {
      const usuario = new Usuario({
        id: null,
        nomeCompleto: 'Ana Exemplo',
        email: 'ana@exemplo.com',
        cpf: '52998224725',
        dataNascimento: new Date('1990-04-12T12:00:00Z'),
        telefone: '62999991234',
        cep: '74000000',
        endereco: 'Rua Exemplo',
        bairro: 'Centro',
        perfil: 1,
        ativo: true,
        exigeTrocaSenha,
      });
      const funcionario = Object.assign(new FuncionarioOrmEntity(), { id: 10 });

      const resultado = new UsuarioMapper().paraNovoUsuario(
        usuario,
        funcionario,
        'hash',
      );

      expect(resultado.senhaTrocada).toBe(senhaTrocada);
    },
  );
});
