import { Body, Controller, Post, Version } from '@nestjs/common';
import { TokenService } from './token.service';
import { TokenGetTokenV1Dto } from './token.dto';

@Controller('token')
export class TokenController {
  constructor(private readonly tokenService: TokenService) {}

  @Version('1')
  @Post('get_token')
  async getToken(@Body() body: TokenGetTokenV1Dto) {
    return this.tokenService.getTokenV1(body);
  }
}
