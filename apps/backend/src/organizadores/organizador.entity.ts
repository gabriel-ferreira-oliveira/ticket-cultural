import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../common/crud/base.entity';

@Entity('organizadores')
export class Organizador extends BaseEntity {
  @Column({ type: 'varchar', length: 50 })
  nome!: string;

  @Column({ type: 'varchar', length: 10 })
  sigla!: string;

  @Column({ type: 'varchar', length: 30 })
  contato!: string;

  @Column({ type: 'varchar', length: 255 })
  email!: string;

  @Column({ type: 'boolean', default: true })
  ativo!: boolean;
}
