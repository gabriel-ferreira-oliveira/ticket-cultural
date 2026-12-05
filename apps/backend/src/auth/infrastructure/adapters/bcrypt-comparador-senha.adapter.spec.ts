import * as bcrypt from 'bcrypt';
import { BcryptComparadorSenhaAdapter } from './bcrypt-comparador-senha.adapter';

jest.mock('bcrypt');

describe('BcryptComparadorSenhaAdapter', () => {
  const adapter = new BcryptComparadorSenhaAdapter();

  it('delega a comparação ao bcrypt', async () => {
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);

    await expect(adapter.comparar('senha', 'hash')).resolves.toBe(true);
    expect(bcrypt.compare).toHaveBeenCalledWith('senha', 'hash');
  });

  it('retorna false quando o bcrypt rejeita a senha', async () => {
    (bcrypt.compare as jest.Mock).mockResolvedValue(false);

    await expect(adapter.comparar('senha', 'hash')).resolves.toBe(false);
  });
});
