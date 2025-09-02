import { Module } from '@nestjs/common';
import { UserService } from './user.service';
import { UserController } from './user.controller';
import { VerificationCodeModule } from '../verification-code/verification-code.module';
import { AuthModule } from '../auth/auth.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RedisModule } from '../redis/redis.module';
import { TokenGuard } from 'src/common/guards/token.guard';

@Module({
  imports: [
    VerificationCodeModule, 
    AuthModule,
    RedisModule,
    TypeOrmModule.forFeature([], 'primary')
  ],
  providers: [UserService, TokenGuard],
  controllers: [UserController],
})
export class UserModule {}
