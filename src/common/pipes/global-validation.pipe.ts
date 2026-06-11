import { ValidationPipe, ValidationError } from '@nestjs/common';
import { ValidationErrors } from 'src/common/types/validation-errors';
import { ValidationException } from '../exceptions/validation.exception';

export const GlobalValidationPipe = new ValidationPipe({
  whitelist: true,
  transform: true,
  exceptionFactory: (errors: ValidationError[]) => {
    const formattedErrors = formatErrors(errors);

    throw new ValidationException(formattedErrors);
  },
  transformOptions: {
    enableImplicitConversion: true,
  },
});

function formatErrors(
  errors: ValidationError[],
  parentPath = '',
): ValidationErrors {
  return errors.reduce((acc, error) => {
    const path = parentPath
      ? `${parentPath}.${error.property}`
      : error.property;

    if (error.constraints) {
      acc[path] = Object.values(error.constraints)[0];
    }

    if (error.children?.length) {
      Object.assign(acc, formatErrors(error.children, path));
    }

    return acc;
  }, {} as ValidationErrors);
}
