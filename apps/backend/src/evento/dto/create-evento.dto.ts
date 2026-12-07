import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateEventoDto {

  @ApiProperty({
    example: 'Orquestra Jovem de Anápolis - Espetáculo 1',
    description: 'Título do evento',
  })
  @IsString()
  @IsNotEmpty({ message: 'O título do evento é obrigatório' })
  titulo!: string;

  @ApiProperty({
    example: 'Espetáculo da Orquestra Jovem de Anápolis - Beethoven',
    description: 'Descrição do evento',
  })
  @IsString()
  @IsNotEmpty({ message: 'Descrição do evento é obrigatória' })
  descricao!: string;

  @ApiProperty()
  @IsNotEmpty({ message: 'O tempo de antecedência é obrigatório' })
  antecedencia_emissao_hora!: number;
  
  @ApiProperty()
  @IsNotEmpty({ message: 'O tempo de tolerâcia é obrigatório'})
  tempo_tolerancia!: number;

  @ApiProperty({description: 'Status do evento (calculado dinamicamente com base na data/horario de início e data/horario fim'})
  @IsString()
  @IsOptional()
  status!: string;
  
  @ApiProperty({description: 'Data e horário de início gravado na forma de timestamp'})
  @IsNotEmpty()
  @Type(() => Date)
  data_horario_inicio!: Date;

  @ApiProperty({description: 'Data e horário de fim gravado na forma de timestamp'})
  @Type(() => Date)
  data_horario_fim!: Date;
}
