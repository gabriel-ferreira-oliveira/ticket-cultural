import {
  ArrayUnique,
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { FormFieldMeta } from '../../common/crud/decorators/form-field-meta.decorator';

export class BaseManagedUserDto {
  @FormFieldMeta({
    label: 'Título',
    inputType: 'text',
    placeholder: 'Título do evento',
    order: 2,
  })
  @ApiProperty({
    example: 'Orquestra Jovem de Anápolis - Espetáculo Tributo Beethoven',
    description: 'Título do evento',
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.toUpperCase().trim() : value,
  )
  @IsNotEmpty({ message: 'O título do evento é obrigatório' })
  titulo!: string;

  @FormFieldMeta({
    label: 'Descrição',
    inputType: 'text',
    placeholder: 'Descrição do evento',
    order: 1,
  })
  @ApiProperty({
    example: 'Espetáculo apresentado pela Orquestra Jovem de Anápolis em tributo aos 257 anos do nascimento de Beethoven',
    description: 'Descrição do evento a ser preenchida',
    maxLength: 100,
  })
  @IsString()
  @IsNotEmpty({ message: 'A descrição do evento é obrigatória' })
  @MaxLength(250)
  descricao!: string;


  @IsOptional()status!: string;
  data_horario_inicio!: Date;

  data_horario_fim!: Date;

  @FormFieldMeta({
    label: 'Emissão de ingressos antecedência (em horas)',
    inputType: 'number',
    order: 5,
  })
  @ApiProperty({
    example: true,
    description: 'Tempo em horas em que ocorre a emissão de ingressos com antecedência em relação ao horário de  início do evento',
    default: true,
  })

  @FormFieldMeta({
    label: 'Tempo de tolerância para emissão dos ingressos após início do evento',
    inputType: 'number',
    order: 5,
  })
  @ApiProperty({
    example: 50,
    description: 'Tempo em (a definir) para tolerância na emissão de ingressos após o evento já ter iniciado',
  })


  @FormFieldMeta({
    label: 'Organizador',
    inputType: 'multiselect',
    optionsEndpoint: '/organizador',
    optionsValueKey: 'id',
    optionsLabelKey: 'nome_organizador',
    entityRelationProperty: 'perfis',
    entityRelationValueKey: 'id',
    order: 4,
  })
  @ApiPropertyOptional({
    example: ['d84b2c8a-1c32-45c1-8409-51a43ffb90a1'],
    description: 'Lista de IDs dos organizadores',
    type: [String],
  })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsUUID('4', { each: true, message: 'Cada perfilId deve ser um UUID v4' })
  organizadorId?: number;
}
