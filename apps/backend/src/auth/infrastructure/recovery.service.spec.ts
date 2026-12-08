import { RecoveryService } from './recovery.service';

describe('RecoveryService', () => {
  let service: RecoveryService;

  beforeEach(() => {
    service = new RecoveryService();
    jest.spyOn(console, 'log').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('gera um token hexadecimal e o associa ao e-mail', () => {
    const token = service.generateToken('usuario@ueg.br');

    expect(token).toMatch(/^[a-f0-9]{64}$/);
    expect(service.validateToken(token)).toBe('usuario@ueg.br');
  });

  it('retorna null para token desconhecido', () => {
    expect(service.validateToken('token-inexistente')).toBeNull();
  });

  it('expira o token após uma hora', () => {
    const now = jest.spyOn(Date, 'now').mockReturnValue(1_000);
    const token = service.generateToken('usuario@ueg.br');

    now.mockReturnValue(1_000 + 60 * 60 * 1000 + 1);

    expect(service.validateToken(token)).toBeNull();
  });

  it('remove o token', () => {
    const token = service.generateToken('usuario@ueg.br');

    service.deleteToken(token);

    expect(service.validateToken(token)).toBeNull();
  });
});
