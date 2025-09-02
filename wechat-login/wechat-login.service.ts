import { Injectable, Logger } from '@nestjs/common';
import { firstValueFrom } from 'rxjs';
import { HttpService } from "@nestjs/axios"
import { RedisService } from '../redis/redis.service';
import { Cache } from 'cache-manager';
import { Inject } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { join } from 'path';
import { existsSync, readFileSync, writeFileSync } from 'fs';
import { AuthService } from '../auth/auth.service';
import { HttpErrorResponse } from 'src/common/errors/error';
import { ApiErrorCode } from 'src/common/exceptions/api.enumcode';
import { ConfigService } from '@nestjs/config';
import { Conf } from 'src/config/conf';
// import { CACHE_MANAGER } from '@nestjs/cache-manager';


@Injectable()
export class WechatService {
  private readonly logger = new Logger(WechatService.name);
    private readonly token = Conf.wework.token;
    private readonly encodingAESKey = Conf.wework.encodingAESKey;
    private readonly corpId = Conf.wework.corpId;
    private readonly corpSecret = Conf.wework.corpSecret;
    private readonly filePath = join(process.cwd(), 'access_token.json');
  private tokenCache: { token: string; expiresAt: number } | null = null;

  constructor(
    private readonly configService: ConfigService,
    private readonly redisService: RedisService,
    private readonly httpService: HttpService,
    private readonly authService: AuthService,
    @Inject(CACHE_MANAGER) private cache: Cache
  ) {


  }


async getAccessToken1(): Promise<string> {
  const now = Date.now() / 1000;

  console.log('token缓存检查');
  const cachedToken = await this.redisService.get('wechat_access_token');
  if (cachedToken) {
    try {
      this.tokenCache = JSON.parse(cachedToken);
      if (this.tokenCache.expiresAt - now > 200) {
        console.log('token缓存有效');
        return this.tokenCache.token;
      }
    } catch {
    }
  }

  // 拉新 token 
  const url = `https://qyapi.weixin.qq.com/cgi-bin/gettoken?corpid=${Conf.wework.corpId}&corpsecret=${Conf.wework.corpSecret}`;
  const { data } = await firstValueFrom(this.httpService.get(url));

  if (data.errcode !== 0) throw new Error(data.errmsg);

  this.tokenCache = {
    token: data.access_token,
    expiresAt: now + data.expires_in,
  };

  await this.redisService.set(
    'wechat_access_token',
    JSON.stringify(this.tokenCache),
    data.expires_in - 60,
  );
  return this.tokenCache.token;
}


  async getUserId(code: string, accessToken: string): Promise<string> {
    const url = `https://qyapi.weixin.qq.com/cgi-bin/user/getuserinfo?access_token=${accessToken}&code=${code}`;

    try {
      const { data } = await firstValueFrom(this.httpService.get(url));

      if (data.errcode === 0) {
        const userId = data.UserId as string;
        this.logger.log(`获取到的 userid 为: ${userId}`);
        return userId;
      }

      this.logger.warn(`请求 UserId 失败: ${data.errmsg}`);
      return '';
    } catch (err) {
      this.logger.error('调用企业微信接口异常', err);
      return '';
    }
  }

  async getUserDepartId(userid: string, accessToken: string){
    const url = `https://qyapi.weixin.qq.com/cgi-bin/user/get?access_token=${accessToken}&userid=${userid}`
    try {
      const { data } = await firstValueFrom(this.httpService.get(url));

      if (data.errcode === 0) {
        console.log(data)

        this.logger.log(`获取到的 UserDepartId 为: ${data.department}`);
        return data;
      }

      this.logger.warn(`请求 UserDepartId 失败: ${data.errmsg}`);
      return '';
    } catch (err) {
      this.logger.error('调用企业微信接口异常', err);
      return '';
    }
  }

  async getDepartList(accessToken: string){
    const url = `https://qyapi.weixin.qq.com/cgi-bin/department/list?access_token=${accessToken}`

    try {
      const { data } = await firstValueFrom(this.httpService.get(url));

      if (data.errcode === 0) {
        return data;
      }

      this.logger.warn(`请求 DepartList 失败: ${data.errmsg}`);
      return '';
    } catch (err) {
      this.logger.error('调用企业微信接口异常', err);
      return '';
    }
  }

  async getToken(code: string): Promise<{ token: string; userId: number }>{
      console.log("gettoken")
      const token = await this.getAccessToken1();
      console.log("gettoken11")

      const userId = await this.getUserId(code, token);
      const userDepatId = await this.getUserDepartId(userId, token);
      const departList = await this.getDepartList(token);
      const userDepts: number[] = userDepatId.department;
      try {
        // 校验企业微信用户 ID
        const user = await this.authService.autoDepTokenByWechat(String(userDepts[0]));
        // console.log("departList:", departList);
        // console.log("user:", user.token);
        // 生成并返回 token
        return { token: user.token, userId: userDepts[0] };
      } catch (error) {
        if (error instanceof HttpErrorResponse) {
          throw error;
        } else {
          this.logger.error('企业微信登录失败', error);
          throw new HttpErrorResponse(ApiErrorCode.WECHAT_LOGIN_ERR, '企业微信登录失败');
        }
      }
  }
}