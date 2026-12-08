import { ApiProperty } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { FormFieldMeta } from '../../common/crud/decorators/form-field-meta.decorator';

export class CreateEventoDto {
  @FormFieldMeta({
    label: 'Organizador',
    inputType: 'select',
    optionsEndpoint: '/organizadores/opcoes',
    optionsValueKey: 'id',
    optionsLabelKey: 'nome',
    order: 1,
  })
  @ApiProperty({
    description: 'Identificador do organizador ativo responsável pelo evento',
    format: 'uuid',
  })
  @IsUUID('4', { message: 'O organizador informado é inválido' })
  @IsNotEmpty({ message: 'O organizador do evento é obrigatório' })
  id_organizador!: string;

  @FormFieldMeta({
    label: 'Título',
    inputType: 'text',
    placeholder: 'Título do evento',
    order: 1,
  })
  @ApiProperty({
    example: 'Orquestra Jovem de Anápolis - Espetáculo 1',
    description: 'Título do evento',
  })
  @IsString()
  @IsNotEmpty({ message: 'O título do evento é obrigatório' })
  titulo!: string;

  @FormFieldMeta({
    label: 'Descrição',
    inputType: 'text',
    placeholder: 'Descrição do evento',
    order: 2,
  })
  @ApiProperty({
    example: 'Espetáculo da Orquestra Jovem de Anápolis - Beethoven',
    description: 'Descrição do evento',
  })
  @IsString()
  @IsNotEmpty({ message: 'Descrição do evento é obrigatória' })
  descricao!: string;

  @FormFieldMeta({
    label: 'Antecedência para emissão (horas)',
    inputType: 'number',
    order: 3,
  })
  @ApiProperty({ type: Number, minimum: 0 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @IsNotEmpty({ message: 'O tempo de antecedência é obrigatório' })
  antecedencia_emissao_hora!: number;

  @FormFieldMeta({
    label: 'Tolerância após o início (minutos)',
    inputType: 'number',
    order: 4,
  })
  @ApiProperty({ type: Number, minimum: 0 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @IsNotEmpty({ message: 'O tempo de tolerâcia é obrigatório' })
  tempo_tolerancia!: number;

  @FormFieldMeta({
    label: 'Status',
    hidden: true,
    readOnly: true,
    order: 99,
  })
  @ApiProperty({
    description:
      'Status do evento, calculado dinamicamente com base nos horários de início e fim',
  })
  @IsString()
  @IsOptional()
  status!: string;

  @FormFieldMeta({
    label: 'Data e horário de início',
    inputType: 'datetime-local',
    order: 5,
  })
  @ApiProperty({
    description: 'Data e horário de início do evento',
    type: String,
    format: 'date-time',
  })
  @IsNotEmpty()
  @Type(() => Date)
  data_horario_inicio!: Date;

  @FormFieldMeta({
    label: 'Data e horário de término',
    inputType: 'datetime-local',
    order: 6,
  })
  @ApiProperty({
    description: 'Data e horário de término do evento',
    type: String,
    format: 'date-time',
  })
  @IsNotEmpty()
  @Type(() => Date)
  data_horario_fim!: Date;
}
