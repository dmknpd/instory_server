import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { UserService } from './services/user.service';
import { UserRepository } from './repositories/user.repository';
import { UserController } from './controllers/user.controller';
import { UploadModule } from 'src/upload/upload.module';
import { UserEmitterService } from './events/user-emitter.service';

@Module({
  imports: [TypeOrmModule.forFeature([User]), UploadModule],
  controllers: [UserController],
  providers: [UserService, UserRepository, UserEmitterService],
  exports: [UserService],
})
export class UserModule {}
