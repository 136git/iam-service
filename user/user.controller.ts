import { Body, Controller, Get, Headers, Post, UseGuards, Version } from '@nestjs/common';
import { UserService } from './user.service';
import { SignGuard } from 'src/common/guards/sign.guard';
import { TokenGuard } from 'src/common/guards/token.guard';
import { LoginDto, LoginV2Dto, LoginV3Dto, ChangePasswordDto, AddUserDto, DeleteUserDto, UnlockUserDto, SearchUserDto } from './dto';

@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Post('login')
  @Version('1')
  // @UseGuards(SignGuard)
  async login(@Body() body: LoginDto) {
    return await this.userService.login(body);
  }

  @Post('login')
  @Version('2')
  @UseGuards(SignGuard)
  async loginV2(@Body() body: LoginV2Dto) {
    return await this.userService.loginV2(body);
  }


  @Post('login')
  @Version('3')
  // @UseGuards(SignGuard)
  async loginV3(
    @Body() body: LoginV3Dto) {
    return await this.userService.loginV3(body);
  }

  @Post('change-pwd')
  @Version('3')
  @UseGuards(TokenGuard)
  async changePassword(
    @Headers('token') token: string,
    @Body() body: ChangePasswordDto,
  ) {
    return await this.userService.changePassword(token, body);
  }

  @Post('add')
  @Version('3')
  @UseGuards(TokenGuard)
  async addUser(
    @Headers('token') token: string,
    @Body() body: AddUserDto,
  ) {
    return await this.userService.addUser(token, body);
  }

  @Post('delete')
  @Version('3')
  @UseGuards(TokenGuard)
  async deleteUser(
    @Body() body: DeleteUserDto,
  ) {
    return await this.userService.deleteUser(body);
  }

  @Post('unlock')
  @Version('3')
  @UseGuards(TokenGuard)
  async unlockUser(
    @Body() body: UnlockUserDto,
  ) {
    return await this.userService.unlockUser(body);
  }

  @Post('search')
  @Version('3')
  @UseGuards(TokenGuard)
  async searchUser(
    @Body() body: SearchUserDto,
  ) {
    return await this.userService.searchUser(body);
  }

  @Get('getList')
  @Version('3')
  @UseGuards(TokenGuard)
  async getUserList() {
    return await this.userService.getUserList();
  }
}
