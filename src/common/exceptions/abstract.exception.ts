import { HttpException, HttpStatus } from '@nestjs/common';

export abstract class AbstractException<T = undefined> extends HttpException {
  constructor(message: string, statusCode: HttpStatus, errors?: T) {
    super({ message, errors }, statusCode);
  }
}
