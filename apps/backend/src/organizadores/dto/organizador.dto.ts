import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MaxLength,
} from 'class-validator';
import { createUpdateDto } from '../../common/crud/create-update-dto';
import { FormFieldMeta } from '../../common/crud/decorators/form-field-meta.decorator';

export class CreateOrganizadorDto {
  @FormFieldMeta({
    label: 'Nome',
    inputType: 'text',
    placeholder: 'Nome do organizador',
    order: 1,
  })
  @ApiProperty({ maxLength: 50, example: 'Secretaria de Estado da Cultura' })
  @IsString()
  @IsNotEmpty({ message: 'O nome do organizador é obrigatório' })
  @MaxLength(50, { message: 'O nome deve ter no máximo 50 caracteres' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  nome!: string;

  @FormFieldMeta({
    label: 'Sigla',
    inputType: 'text',
    placeholder: 'SECULT',
    order: 2,
  })
  @ApiProperty({ maxLength: 5, example: 'SECULT' })
  @IsString()
  @IsNotEmpty({ message: 'A sigla do organizador é obrigatória' })
  @MaxLength(10, { message: 'A sigla deve ter no máximo 5 caracteres' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  sigla!: string;

  @FormFieldMeta({
    label: 'Contato / telefone',
    inputType: 'text',
    placeholder: '(62) 99999-9999',
    order: 3,
  })
  @ApiProperty({ maxLength: 30, example: '(62) 99999-9999' })
  @IsString()
  @IsNotEmpty({ message: 'O contato do organizador é obrigatório' })
  @MaxLength(30, { message: 'O contato deve ter no máximo 30 caracteres' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  contato!: string;

  @FormFieldMeta({
    label: 'E-mail',
    inputType: 'email',
    placeholder: 'contato@secult.go.gov.br',
    order: 4,
  })
  @ApiPropertyOptional({
    example: 'contato@secult.go.gov.br',
  })
  @IsEmail({}, { message: 'Informe um e-mail válido' })
  @IsNotEmpty({ message: 'O e-mail do organizador é obrigatório' })
  @MaxLength(255)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  email!: string;
}

export class UpdateOrganizadorDto extends createUpdateDto(
  CreateOrganizadorDto,
) {}
