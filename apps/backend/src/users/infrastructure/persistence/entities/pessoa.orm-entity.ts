import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('Pessoa')
export class Pessoa {
  @PrimaryGeneratedColumn({ name: 'id_pessoa' })
  id!: number;

  @Column({ type: 'varchar', length: 200 })
  nome!: string;

  @Column({ name: 'data_nascimento', type: 'date' })
  dataNascimento!: Date;

  @Column({ type: 'varchar', length: 200 })
  cpf!: string;

  @Column({ type: 'varchar', length: 200 })
  cep!: string;

  @Column({ type: 'varchar', length: 200 })
  telefone!: string;

  @Column({ type: 'varchar', length: 200 })
  endereco!: string;

  @Column({ type: 'varchar', length: 200 })
  bairro!: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  sexo!: string | null;
}
