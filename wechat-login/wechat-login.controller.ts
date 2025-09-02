import {  Body, Controller, Get, Post, Query, Res, UseGuards, Version } from '@nestjs/common';
import { WechatService } from './wechat-login.service';
// import * as xml2js from 'xml2js';
import { Response } from 'express';
import { SignGuard } from 'src/common/guards/sign.guard';
import axios from 'axios';
import { ColdObservable } from 'rxjs/internal/testing/ColdObservable';
@Controller('wechat-login')
export class WechatController {
  logger: any;
  constructor(private readonly wechatService: WechatService,
  ) {}
  private readonly suiteId = 'ww3b753a2884b67672';
  private readonly suiteSecret = 'EY-jMUem8KM1dnIimUKYxMAngBiZYResni4QduDeC_E';


@Get('1')
indexedDB(@Res() res: Response,
  @Query('code') code: string){
  const url = "http://daweiai.cn:19210/index.html"
  console.log("code:" ,code)
  return res.redirect(url);
}

  @Post('get')
  @Version('1')
  // @UseGuards(SignGuard)
  async getUserId1(@Body('code') code: string) {
      const res = await this.wechatService.getToken(code);
      return { token: res.token, userId: res.userId };
  }
}