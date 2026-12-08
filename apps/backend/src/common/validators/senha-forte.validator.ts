import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
} from 'class-validator';
import {
  avaliarSenhaForte,
  mensagemSenhaForte,
} from '../domain/validators/senha.validator';

export function SenhaForte(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string): void {
    registerDecorator({
      name: 'senhaForte',
      target: object.constructor,
      propertyName,
      options: validationOptions,
      validator: {
        validate(value: unknown): boolean {
          return avaliarSenhaForte(value).valida;
        },
        defaultMessage(args: ValidationArguments): string {
          const { faltantes } = avaliarSenhaForte(args.value);
          return mensagemSenhaForte(faltantes);
        },
      },
    });
  };
}
