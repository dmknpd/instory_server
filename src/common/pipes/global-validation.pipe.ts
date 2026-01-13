import { ValidationPipe, ValidationError } from '@nestjs/common';
import { ValidationErrors } from 'src/common/types/validation-errors';
import { ValidationException } from '../exceptions/validation.exception';

export const GlobalValidationPipe = new ValidationPipe({
  whitelist: true,
  transform: true,
  exceptionFactory: (errors: ValidationError[]) => {
    // Format errors => { field: firstMessage }
    const formattedErrors = errors.reduce((acc, error) => {
      if (error.constraints) {
        const firstMessage = Object.values(error.constraints)[0];
        acc[error.property] = firstMessage;
      }
      return acc;
    }, {} as ValidationErrors);

    throw new ValidationException(formattedErrors);
  },
  transformOptions: {
    enableImplicitConversion: true,
  },
});
