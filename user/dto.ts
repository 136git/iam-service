import {
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';

export class LoginDto {
  @IsOptional()
  @IsString()
  phone_number: string;

  @IsOptional()
  @IsString()
  verification_code: string;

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

export class LoginV2Dto {
  @IsOptional()
  @IsString()
  phone_number?: string;

  @IsOptional()
  @IsString()
  email?: string;

  @IsNotEmpty()
  @IsNumber()
  @IsIn([1, 2])
  type: number;

  @IsOptional()
  @IsString()
  verification_code: string;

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

export class LoginV3Dto {
  @IsNotEmpty()
  @IsString()
  username: string;

  @IsNotEmpty()
  @IsString()
  password: string;

  @IsNotEmpty()
  @IsNumber()
  timestamp: number;

  @IsNotEmpty()
  @IsString()
  sign: string;
}

export class ChangePasswordDto {
  @IsNotEmpty()
  @IsString()
  username: string;

  @IsNotEmpty()
  @IsString()
  old_password: string;

  @IsNotEmpty()
  @IsString()
  new_password: string;

}

export class AddUserDto {
  @IsNotEmpty()
  @IsString()
  username: string;

  @IsNotEmpty()
  @IsString()
  password: string;

}

export class DeleteUserDto {
  @IsNotEmpty()
  @IsString()
  username: string;
}

export class UnlockUserDto {
  @IsNotEmpty()
  @IsString()
  username: string;
}

export class SearchUserDto {
  @IsNotEmpty()
  @IsString()
  username: string;
}
