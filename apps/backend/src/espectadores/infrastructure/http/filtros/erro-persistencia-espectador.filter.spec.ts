import { ArgumentsHost } from '@nestjs/common';
import { QueryFailedError } from 'typeorm';
import { ErroPersistenciaEspectadorFilter } from './erro-persistencia-espectador.filter';

describe('ErroPersistenciaEspectadorFilter', () => {
  it('não expõe valores sensíveis recebidos no erro do banco', () => {
    const json = jest.fn();
    const status = jest.fn().mockReturnValue({ json });
    const host = {
      switchToHttp: () => ({
        getResponse: () => ({ status }),
        getRequest: () => ({ url: '/espectadores/busca?q=cpf' }),
      }),
    } as unknown as ArgumentsHost;
    const driverError = Object.assign(new Error('detalhe sensível da linha'), {
      code: '23505',
    });
    new ErroPersistenciaEspectadorFilter().catch(
      new QueryFailedError('sql com detalhe', [], driverError),
      host,
    );
    expect(status).toHaveBeenCalledWith(409);
    expect(JSON.stringify(json.mock.calls)).not.toContain('detalhe sensível');
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ path: '/espectadores/busca' }),
    );
  });
});
