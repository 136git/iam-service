import {
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';

export class VerificationCodeGetDto {
  @IsNotEmpty()
  @IsString()
  phone_number: string;

  @IsNotEmpty()
  @IsNumber()
  timestamp: number;

  @IsNotEmpty()
  @IsString()
  sign: string;

  @IsNotEmpty()
  @IsNumber()
  @IsIn([1, 2, 3])
  server: number;
}

export class VerificationCodeGetV2Dto {
  @IsOptional()
  @IsString()
  phone_number?: string;

  @IsOptional()
  @IsString()
  email?: string;

  @IsNumber()
  @IsNotEmpty()
  @IsIn([1, 2])
  type: number; // 1: phone, 2: email

  @IsNotEmpty()
  @IsNumber()
  timestamp: number;

  @IsNotEmpty()
  @IsString()
  sign: string;

  @IsNotEmpty()
  @IsNumber()
  @IsIn([1, 2, 3])
  server: number;
}
