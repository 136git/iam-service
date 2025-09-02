import { Body, Controller, Post, UseGuards, Version } from '@nestjs/common';
import { SignGuard } from 'src/common/guards/sign.guard';
import { VerificationCodeGetDto, VerificationCodeGetV2Dto } from './dto';
import { VerificationCodeService } from './verification-code.service';

@Controller('verification_code')
export class VerificationCodeController {
  constructor(
    private readonly verificationCodeService: VerificationCodeService,
  ) {}

  @Post('get')
  @Version('1')
  @UseGuards(SignGuard)
  async get(@Body() body: VerificationCodeGetDto) {
    return await this.verificationCodeService.get(body);
  }

  @Post('get')
  @Version('2')
  @UseGuards(SignGuard)
  async geV2(@Body() body: VerificationCodeGetV2Dto) {
    return await this.verificationCodeService.getV2(body);
  }
}
