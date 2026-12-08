import 'reflect-metadata';
import { OPERATION_KEY } from '../auth/permissions/operation.decorator';
import {
  DependentesController,
  TiposDeficienciaController,
} from './dependentes.controller';

describe('permissões das rotas de dependentes', () => {
  it.each([
    ['criar', 'espectadores:editar'],
    ['listar', 'espectadores:buscar'],
    ['atualizar', 'espectadores:editar'],
    ['remover', 'espectadores:editar'],
  ] as const)('%s exige %s', (metodo, role) => {
    expect(
      Reflect.getMetadata(
        OPERATION_KEY,
        DependentesController.prototype[metodo],
      ),
    ).toBe(role);
  });
  it('limita a consulta do catálogo a quem pode cadastrar espectadores', () => {
    expect(
      Reflect.getMetadata(
        OPERATION_KEY,
        TiposDeficienciaController.prototype.listar,
      ),
    ).toBe('espectadores:cadastrar');
  });
});
