import { Injectable } from '@nestjs/common';
import { Logger } from 'src/common/log/log4js';
import { VerificationCodeService } from '../verification-code/verification-code.service';
import { AuthService } from '../auth/auth.service';
import { ServerTypeEnum } from 'src/common/enum/server-type.enum';
import { WeilaiAppService } from '../auth/weilai-app/weilai-app.service';
import { HttpErrorResponse } from 'src/common/errors/error';
import { ApiErrorCode } from 'src/common/exceptions/api.enumcode';
import { OrgManagementService } from '../auth/org-management/org-management.service';
import { LoginDto, LoginV2Dto, LoginV3Dto, ChangePasswordDto, AddUserDto, DeleteUserDto, UnlockUserDto, SearchUserDto } from './dto';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { AppUser } from 'src/entities/primary/app-user.entity';
import { DeployUserEntity } from 'src/entities/primary/deploy_user.entity';
import { RedisService } from '../redis/redis.service';
import { first } from 'rxjs';
import SnowFlaked from 'snowflake-id';
import { Utils } from 'src/common/utils';
import { CryptoUtils } from 'src/common/crypto.utils';

/**
 * 用户服务
 * 提供用户登录、认证等核心功能
 * 集成了验证码校验和token生成服务
 */
@Injectable()
export class UserService {
  private readonly logger = new Logger('UserService');

  constructor(
    private readonly authService: AuthService,
    private readonly weilaiAppService: WeilaiAppService,
    private readonly orgManagementService: OrgManagementService,
    private readonly verificationCodeService: VerificationCodeService,
    @InjectDataSource('primary')
    private readonly primaryDataSource: DataSource,
    private readonly redisService: RedisService,
  ) {}


  private async findAppUserByUsername(username: string): Promise<AppUser | null> {
  return this.primaryDataSource
    .getRepository(AppUser)
    .createQueryBuilder('user')
    .where('BINARY user.user_name = :username', { username })
    .getOne();
}

  /**
   * 用户登录
   * 验证短信验证码并生成用户token
   * @param {Object} body 登录请求体
   * @param {string} body.verification_code 验证码
   * @param {string} body.phone_number 手机号
   * @param {number} body.server 服务类型
   * @returns {Promise<{token: string, user_id?: string}>} 返回token信息
   * @throws {HttpErrorResponse} 当验证码校验失败时抛出异常
   */
  async login(body: LoginDto) {
    try {
      const { verification_code, phone_number, server } = body;

      // 校验验证码
      await this.verificationCodeService.check(
        phone_number,
        verification_code,
        server,
      );
      console.log('server:', server)
      switch (server) {
        case ServerTypeEnum.DEPLOY_PLATFORM:
          {
            return await this.authService.autoDepToken(phone_number);
          }
          break;

        case ServerTypeEnum.WEILAI_APP:
          {
            return await this.weilaiAppService.login(phone_number);
          }
          break;

        case ServerTypeEnum.ORG_MANAGEMENT:
          {
            return await this.orgManagementService.login(phone_number);
          }
          break;

        default:
          break;
      }
      // 生成并返回token
    } catch (error) {
      if (error instanceof HttpErrorResponse) {
        throw error;
      } else {
        this.logger.error('check:', error);
        throw new HttpErrorResponse(
          ApiErrorCode.VERIFICATION_CODE_CHECK_ERR,
          '验证码验证异常',
        );
      }
    }
  }

  /**
   * 用户登录
   * 验证短信验证码并生成用户token
   * @param {Object} body 登录请求体
   * @param {string} body.verification_code 验证码
   * @param {string} body.phone_number 手机号
   * @param {string} body.email 邮箱
   * @param {number} body.type 登录类型（默认手机号）；1：手机号，2：邮箱
   * @param {number} body.server 服务类型
   * @returns {Promise<{token: string, user_id?: string}>} 返回token信息
   * @throws {HttpErrorResponse} 当验证码校验失败时抛出异常
   */
  async loginV2(body: LoginV2Dto) {
    try {
      const { verification_code, phone_number, email, type, server } = body;
      if (1 == type && !phone_number) {
        throw new HttpErrorResponse(ApiErrorCode.DATA_ERR, '手机号不能为空');
      }

      if (2 == type && !email) {
        throw new HttpErrorResponse(ApiErrorCode.DATA_ERR, '邮箱不能为空');
      }

      // 校验验证码
      await this.verificationCodeService.check(
        1 == type ? phone_number : email,
        verification_code,
        server,
      );
      switch (server) {
        case ServerTypeEnum.DEPLOY_PLATFORM:
          {
            return await this.authService.autoDepToken(phone_number);
          }
          break;

        case ServerTypeEnum.WEILAI_APP:
          {
            switch (type) {
              case 1:
                {
                  return await this.weilaiAppService.login(phone_number);
                }
                break;

              case 2:
                {
                  return await this.weilaiAppService.loginV2(email);
                }
                break;
            }
          }
          break;

        case ServerTypeEnum.ORG_MANAGEMENT:
          {
            switch (type) {
              case 1:
                {
                  return await this.orgManagementService.login(phone_number);
                }
                break;

              case 2:
                {
                  return await this.orgManagementService.loginV2(email);
                }
                break;
            }
          }
          break;

        default:
          break;
      }
      // 生成并返回token
    } catch (error) {
      if (error instanceof HttpErrorResponse) {
        throw error;
      } else {
        this.logger.error('check:', error);
        throw new HttpErrorResponse(
          ApiErrorCode.VERIFICATION_CODE_CHECK_ERR,
          '验证码验证异常',
        );
      }
    }
  }

  async loginWithWechat(wechatUserId: string) {
    try {
      // 校验企业微信用户 ID
      const user = await this.authService.autoDepTokenByWechat(wechatUserId);

      // 生成并返回 token
      return user;
    } catch (error) {
      if (error instanceof HttpErrorResponse) {
        throw error;
      } else {
        this.logger.error('企业微信登录失败', error);
        throw new HttpErrorResponse(ApiErrorCode.WECHAT_LOGIN_ERR, '企业微信登录失败');
      }
    }
  }

  /**
   * 用户名密码登录
   * 验证用户名和密码并生成用户token
   * @param {Object} body 登录请求体
   * @param {string} body.username 用户名
   * @param {string} body.password 密码
   * @param {number} body.timestamp 时间戳
   * @param {string} body.sign 签名
   * @returns {Promise<{token: string, username: string, message: string}>} 返回token和用户名
   * @throws {HttpErrorResponse} 当用户名或密码错误时抛出异常
   */
  async loginV3(body: LoginV3Dto) {
    try {
      const { username, password, timestamp, sign } = body;
      
      // 验证时间戳有效性（5分钟内有效）
      // const timestampNow = Date.now();
      // if (Math.abs(timestampNow - timestamp) > 5 * 60 * 1000) {
      //   throw new HttpErrorResponse(
      //     ApiErrorCode.VALIDATION_FAILED,
      //     '请求已过期',
      //   );
      // }
      
      // 验证签名（使用SM3哈希）
      const signData = `$Dawei-AI&${timestamp}_UnifiedAuth`;
      const hashedSign = CryptoUtils.sm3Hash(signData);
      // console.log('signData:', sign);
      // console.log('hashedSign:', hashedSign);
      if (sign !== hashedSign) {
        throw new HttpErrorResponse(
          ApiErrorCode.VALIDATION_FAILED,
          '签名验证失败',
        );
      }
      
      // 检查用户是否被锁定
      const lockKey = `user_lock:${username}`;
      const isLocked = await this.redisService.get(lockKey);
      if (isLocked) {
        throw new HttpErrorResponse(
          ApiErrorCode.VALIDATION_FAILED,
          '账号已被锁定，请联系管理员解锁',
        );
      }

      // 查询用户信息（区分大小写）
      const user = await this.findAppUserByUsername(username);

      // 检查用户是否存在
      if (!user) {
        throw new HttpErrorResponse(
          ApiErrorCode.ACCOUNT_UNREGISTERED,
          '用户不存在',
        );
      }

      // 验证密码（使用SM3哈希进行比较）
      const hashedPassword = CryptoUtils.sm3Hash(password);
      
      if (user.password !== hashedPassword) {
        // 记录登录失败次数
        const failKey = `login_fail:${username}`;
        const failCount = await this.redisService.get(failKey);
        const newFailCount = failCount ? parseInt(failCount) + 1 : 1;
        
        // 设置失败次数，有效期10分钟
        await this.redisService.set(failKey, newFailCount.toString(), 10 * 60);
        
        // 如果失败次数超过3次，锁定账号
        if (newFailCount >= 3) {
          // 锁定用户账号
          user.is_lock = true;
          await this.primaryDataSource.getRepository(AppUser).save(user);
          
          // 设置锁定状态，有效期10分钟
          // await this.redisService.set(lockKey, '1', 10 * 60);
          
          throw new HttpErrorResponse(
            ApiErrorCode.VALIDATION_FAILED,
            '登录失败次数过多，账号已被锁定',
          );
        }
        
        throw new HttpErrorResponse(
          ApiErrorCode.VALIDATION_FAILED,
          `密码错误，您还有${4 - newFailCount}次机会`,
        );
      }
      
      // 检查用户是否被锁定
      if (user.is_lock) {
        throw new HttpErrorResponse(
          ApiErrorCode.VALIDATION_FAILED,
          '账号已被锁定，请联系管理员',
        );
      }

      // 登录成功，清除失败记录
      const failKey = `login_fail:${username}`;
      await this.redisService.del(failKey);

      // 生成token
      const tokenResult = await this.authService.autoDepTokenByApp(user.user_name);

      // 返回结果
      return {
        token: tokenResult.token,
        username: user.user_name,
        // dawei_app_user_id: user.user_id,
        // is_first_login: user.is_first_login,

        message: '登录成功',
      };
    } catch (error) {
      if (error instanceof HttpErrorResponse) {
        throw error;
      } else {
        this.logger.error('登录失败:', error);
        throw new HttpErrorResponse(
          ApiErrorCode.VALIDATION_FAILED,
          '登录异常',
        );
      }
    }
  }

  /**
   * 修改用户密码
   * 验证旧密码并更新为新密码
   * @param {string} token 请求头中的token
   * @param {Object} body 修改密码请求体
   * @param {string} body.username 用户名
   * @param {string} body.old_password 旧密码
   * @param {string} body.new_password 新密码
   * @returns {Promise<{is_success: boolean}>} 返回是否修改成功
   * @throws {HttpErrorResponse} 当验证失败或数据库操作异常时抛出异常
   */
  async changePassword(token: string, body: ChangePasswordDto) {
    try {
      const { username, old_password, new_password } = body;

      // 验证token（这里简化处理，实际应用中可能需要更复杂的验证）
      if (!token) {
        throw new HttpErrorResponse(
          ApiErrorCode.VALIDATION_FAILED,
          'token不能为空',
        );
      }

      // 查询用户信息（区分大小写）
      const user = await this.findAppUserByUsername(username);

      // 检查用户是否存在
      if (!user) {
        throw new HttpErrorResponse(
          ApiErrorCode.ACCOUNT_UNREGISTERED,
          '用户不存在',
        );
      }

      // 验证旧密码（使用SM3哈希进行比较）
      const hashedOldPassword = CryptoUtils.sm3Hash(old_password);
      console.log('hashedOldPassword:', hashedOldPassword);
      console.log('user.password:', user.password);
      if (user.password !== hashedOldPassword) {
        throw new HttpErrorResponse(
          ApiErrorCode.VALIDATION_FAILED,
          '原密码错误',
        );
      }
    
      // 使用SM3哈希新密码
      const hashedNewPassword = CryptoUtils.sm3Hash(new_password);
      // 更新密码
      user.password = hashedNewPassword;
      // user.is_first_login = false; // 修改密码后不再是首次登录
      await this.primaryDataSource.getRepository(AppUser).save(user);

      // 返回结果
      return {
        is_success: true,
      };
    } catch (error) {
      if (error instanceof HttpErrorResponse) {
        throw error;
      } else {
        this.logger.error('修改密码失败:', error);
        throw new HttpErrorResponse(
          ApiErrorCode.VALIDATION_FAILED,
          '修改密码异常',
        );
      }
    }
  }

  /**
   * 新增用户
   * 创建新用户并保存到数据库
   * @param {string} token 请求头中的token
   * @param {Object} body 新增用户请求体
   * @param {string} body.username 用户名
   * @param {string} body.password 密码
   * @returns {Promise<{is_success: boolean}>} 返回是否新增成功
   * @throws {HttpErrorResponse} 当验证失败或数据库操作异常时抛出异常
   */
  async addUser(token: string, body: AddUserDto) {
    try {
      const { username, password } = body;

      // 验证token（这里简化处理，实际应用中可能需要更复杂的验证）
      if (!token) {
        throw new HttpErrorResponse(
          ApiErrorCode.VALIDATION_FAILED,
          'token不能为空',
        );
      }

      // 检查用户是否已存在（区分大小写）
      const existingUser = await this.findAppUserByUsername(username);

      if (existingUser) {
        throw new HttpErrorResponse(
          ApiErrorCode.VALIDATION_FAILED,
          '用户已存在',
        );
      }

      const snowFlaked = new SnowFlaked();
      // const userId = 'user-' + Utils.guid();

      // 使用SM3哈希密码
      const hashedPassword = CryptoUtils.sm3Hash(password);
      
      // 创建新用户
      const newUser = new DeployUserEntity();
      newUser.username = username; // 使用用户名作为user_id
      // newUser.user_name = username;
      newUser.password = hashedPassword;
      newUser.is_lock = false; // 默认不禁用
      // newUser.is_first_login = true; // 默认是首次登录

      // 保存新用户
      await this.primaryDataSource.getRepository(AppUser).save(newUser);

      // 返回结果
      return {
        is_success: true,
      };
    } catch (error) {
      if (error instanceof HttpErrorResponse) {
        throw error;
      } else {
        this.logger.error('新增用户失败:', error);
        throw new HttpErrorResponse(
          ApiErrorCode.VALIDATION_FAILED,
          '新增用户异常',
        );
      }
    }
  }

  /**
   * 删除用户
   * 根据用户名删除用户
   * @param {Object} body 删除用户请求体
   * @param {string} body.username 用户名
   * @returns {Promise<{message: string}>} 返回操作结果信息
   * @throws {HttpErrorResponse} 当验证失败或数据库操作异常时抛出异常
   */
  async deleteUser(body: DeleteUserDto) {
    try {
      const { username } = body;

      // 检查用户是否存在（区分大小写）
      const existingUser = await this.findAppUserByUsername(username);

      if (!existingUser) {
        throw new HttpErrorResponse(
          ApiErrorCode.ACCOUNT_UNREGISTERED,
          '用户不存在',
        );
      }

      // 删除用户
      await this.primaryDataSource.getRepository(AppUser).remove(existingUser);

      // 返回结果
      return {
        message: '用户删除成功',
      };
    } catch (error) {
      if (error instanceof HttpErrorResponse) {
        throw error;
      } else {
        this.logger.error('删除用户失败:', error);
        throw new HttpErrorResponse(
          ApiErrorCode.VALIDATION_FAILED,
          '删除用户异常',
        );
      }
    }
  }

  /**
   * 解锁用户
   * 将指定用户的is_lock字段设置为false
   * @param {Object} body 解锁用户请求体
   * @param {string} body.username 用户名
   * @returns {Promise<{message: string, code: number}>} 返回操作结果信息
   * @throws {HttpErrorResponse} 当验证失败或数据库操作异常时抛出异常
   */
  async unlockUser(body: UnlockUserDto) {
    try {
      const { username } = body;

      // 检查用户是否存在（区分大小写）
      const existingUser = await this.findAppUserByUsername(username);

      if (!existingUser) {
        throw new HttpErrorResponse(
          ApiErrorCode.ACCOUNT_UNREGISTERED,
          '用户不存在',
        );
      }
      if (!existingUser.is_lock) {
        return {
        message: '用户账号未锁定！',
        code: 200,
          };
        }
      // 更新用户锁定状态
      existingUser.is_lock = false;
      await this.primaryDataSource.getRepository(AppUser).save(existingUser);
      const failKey = `login_fail:${username}`;

      await this.redisService.del(failKey);


      // 返回结果
      return {
        message: '用户解锁成功',
        code: 200,
      };
    } catch (error) {
      if (error instanceof HttpErrorResponse) {
        throw error;
      } else {
        this.logger.error('解锁用户失败:', error);
        throw new HttpErrorResponse(
          ApiErrorCode.VALIDATION_FAILED,
          '解锁用户异常',
        );
      }
    }
  }

  /**
   * 搜索用户
   * 根据用户名搜索用户信息
   * @param {Object} body 搜索用户请求体
   * @param {string} body.username 用户名
   * @returns {Promise<{code: number, message: string, data: {username: string, is_lock: boolean}}>} 返回用户信息
   * @throws {HttpErrorResponse} 当验证失败或数据库操作异常时抛出异常
   */
  async searchUser(body: SearchUserDto) {
    try {
      const { username } = body;

      // 检查用户是否存在（区分大小写）
      const existingUser = await this.findAppUserByUsername(username);

      if (!existingUser) {
        throw new HttpErrorResponse(
          ApiErrorCode.ACCOUNT_UNREGISTERED,
          '用户不存在',
        );
      }

      // 返回结果
      return {
        code: 200,
        message: '查询成功',
        data: {
          username: existingUser.user_name,
          is_lock: existingUser.is_lock,
        },
      };
    } catch (error) {
      if (error instanceof HttpErrorResponse) {
        throw error;
      } else {
        this.logger.error('搜索用户失败:', error);
        throw new HttpErrorResponse(
          ApiErrorCode.VALIDATION_FAILED,
          '搜索用户异常',
        );
      }
    }
  }

  /**
   * 获取用户列表
   * 返回所有用户的用户名和锁定状态
   * @returns {Promise<{data: {total: number, list: {username: string, is_lock: boolean}[]}}>} 返回用户列表
   */
  async getUserList() {
    try {
      // 查询所有用户
      const users = await this.primaryDataSource
        .getRepository(AppUser)
        .find({
          select: ['user_name', 'is_lock']
        });

      // 格式化返回数据
      const userList = users.map(user => ({
        username: user.user_name,
        is_lock: user.is_lock
      }));

      // 返回结果
      return {
        data: {
          total: userList.length,
          list: userList
        }
      };
    } catch (error) {
      this.logger.error('获取用户列表失败:', error);
      throw new HttpErrorResponse(
        ApiErrorCode.VALIDATION_FAILED,
        '获取用户列表异常',
      );
    }
  }
}
