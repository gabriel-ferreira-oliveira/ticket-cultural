import 'reflect-metadata';
import { OPERATION_KEY } from '../auth/permissions/operation.decorator';
import { EspectadoresController } from './espectadores.controller';

describe('rotas de espectadores', () => {
  it.each([
    ['criar', 'espectadores:cadastrar'],
    ['editar', 'espectadores:editar'],
    ['buscar', 'espectadores:buscar'],
    ['detalhar', 'espectadores:buscar'],
    ['listar', 'espectadores:listar'],
    ['desabilitar', 'espectadores:desabilitar'],
  ] as const)('%s exige %s', (metodo, role) => {
    expect(
      Reflect.getMetadata(
        OPERATION_KEY,
        EspectadoresController.prototype[metodo],
      ),
    ).toBe(role);
  });
});
