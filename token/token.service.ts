import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectDataSource } from '@nestjs/typeorm';
import { HttpUnauthorizedResult } from 'src/common/errors/error';
import { Logger } from 'src/common/log/log4js';
import { DistributorInfo } from 'src/entities/primary/distributor_info.entity';
import { DataSource } from 'typeorm';
import { TokenGetTokenV1Dto } from './token.dto';
import * as crypto from 'crypto';
import { RedisService } from '../redis/redis.service';

@Injectable()
export class TokenService {
  private readonly logger = new Logger('TokenService');
  constructor(
    @InjectDataSource('primary')
    private readonly primaryDataSource: DataSource,
    private readonly jwtService: JwtService,
    private readonly redisService: RedisService,
  ) {}
  async getTokenV1(body: TokenGetTokenV1Dto) {
    const { access_key_id, timestamp, sign } = body;

    this.logger.debug(access_key_id);

    const timestampCheck = new Date().getTime();

    this.logger.debug(timestampCheck);
    this.logger.debug(timestamp);
    if (Math.abs(timestamp - timestampCheck) > 5 * 60 * 1000) {
      throw new HttpUnauthorizedResult();
    }

    const distributionInfo = await this.primaryDataSource
      .getRepository(DistributorInfo)
      .findOne({
        where: {
          distributor_id: access_key_id,
        },
      });

    this.logger.debug(distributionInfo);

    if (!distributionInfo) {
      throw new HttpUnauthorizedResult();
    }

    const signCheck = crypto
      .createHash('sha1')
      .update(access_key_id + timestamp + distributionInfo.secret)
      .digest('hex');

    this.logger.debug(sign);
    this.logger.debug(signCheck);

    if (sign != signCheck) {
      throw new HttpUnauthorizedResult();
    }

    const payload = {
      access_id: access_key_id,
    };

    const expires_in = new Date().getTime() + 2 * 60 * 60 * 1000;
    const token = 'Bearer ' + this.jwtService.sign(payload);

    await this.redisService.set(
      token,
      JSON.stringify(payload),
      2 * 60 * 60 * 1000,
    );

    return {
      token: token,
      expires_in: expires_in,
    };
  }
}
