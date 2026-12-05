import * as bcrypt from 'bcrypt';
import { BcryptGeradorHashSenhaAdapter } from './bcrypt-gerador-hash-senha.adapter';

jest.mock('bcrypt');

describe('BcryptGeradorHashSenhaAdapter', () => {
  const adapter = new BcryptGeradorHashSenhaAdapter();

  it('gera o hash com custo 10', async () => {
    (bcrypt.hash as jest.Mock).mockResolvedValue('hash-gerado');

    await expect(adapter.gerar('senha')).resolves.toBe('hash-gerado');
    expect(bcrypt.hash).toHaveBeenCalledWith('senha', 10);
  });
});
