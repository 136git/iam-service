import { IsNotEmpty, IsString, IsNumber } from 'class-validator';

export class TokenGetTokenV1Dto {
  //   @ApiProperty({
  //     description: '第三方调用ID',
  //   })
  @IsNotEmpty()
  @IsString()
  readonly access_key_id: string;

  //   @ApiProperty({
  //     description: '校验时间戳',
  //   })
  @IsNotEmpty()
  @IsNumber()
  readonly timestamp: number;

  //   @ApiProperty({
  //     description: '校验sign',
  //   })
  @IsNotEmpty()
  @IsString()
  readonly sign: string;
}
