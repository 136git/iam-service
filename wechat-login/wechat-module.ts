import { Module } from '@nestjs/common';
import { WechatService } from './wechat-login.service';
import { WechatController } from './wechat-login.controller';
import { ConfigModule } from '@nestjs/config';
import { HttpModule } from '@nestjs/axios';
import { CacheModule } from '@nestjs/cache-manager';
import { AuthModule } from '../auth/auth.module';
import { RedisModule } from '../redis/redis.module';


@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    HttpModule,AuthModule,RedisModule,
    CacheModule.register(),
  ],
  providers: [WechatService],
  controllers: [WechatController],
})
export class WechatModule {}
