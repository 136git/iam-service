import { Injectable, Logger } from '@nestjs/common';
import Redis from 'ioredis';
import { Conf } from 'src/config/conf';

@Injectable()
export class RedisService {
  private readonly logger = new Logger('RedisService');

  public client: Redis;
  constructor() {
    this.getClient();
  }

  private async getClient() {
    this.client = new Redis(Conf.redis);
    this.client.on('error', (err) => console.log('Redis cluster Error', err));
    this.client.on('connect', () => console.log('redis连接成功'));
  }

  /**
   * @Description: 设置redis缓存的方法
   * @param key {String} key值
   * @param value {String} key的值
   * @param seconds {Number} 过期时间
   * @return: Promise<any>
   */
  async set(key: string, value: any, seconds?: number) {
    value = JSON.stringify(value);
    if (!seconds) {
      await this.client.set(key, value);
    } else {
      await this.client.set(key, value, 'EX', seconds);
    }
  }

  async ttl(key: string): Promise<number> {
    const time = await this.client.ttl(key);
    return time;
  }

  async expire(key: string, second: number) {
    await this.client.expire(key, second);
  }

  /**
   * @Description: 获取redis缓存中的值
   * @param key {String}
   */
  async get(key: string) {
    const data = await this.client.get(key);
    if (!data) return;
    return JSON.parse(data);
  }

  /**
   * @Description: 根据key删除redis缓存数据
   * @param key {String}
   * @return:
   */
  public async del(key: string): Promise<any> {
    await this.client.del(key);
  }

  /**
   * @Description: 清空redis的缓存
   * @param {type}
   * @return:
   */
  public async flushall(): Promise<any> {
    await this.client.flushall();
  }

  // 列表头插入
  async lpush(key: string, value: any) {
    value = JSON.stringify(value);
    await this.client.lpush(key, value);
  }

  // 列表尾插入
  async rpush(key: string, value: any) {
    await this.client.rpush(key, value);
  }

  // 列表头删除
  async lpop(key: string) {
    const data = await this.client.lpop(key);
    if (!data) return;
    return JSON.parse(data);
  }

  // 列表尾删除
  async rpop(key: string) {
    const data = await this.client.rpop(key);
    if (!data) return;
    return JSON.parse(data);
  }

  // 获取列表长度
  async llen(key: string) {
    const num = await this.client.llen(key);
    return num;
  }

  async sadd(key, value) {
    await this.client.sadd(key, value);
  }

  async zAdd(key: string, score: number, member: string) {
    await this.client.zadd(key, score, member);
  }

  async zRem(key: string, member: string) {
    await this.client.zrem(key, member);
  }

  async zRangeByScore(key: string, minScore: number, maxScore: number) {
    return await this.client.zrangebyscore(key, minScore, maxScore);
  }

  async zScore(key: string, member: string) {
    return await this.client.zscore(key, member);
  }

  async operate(method, value) {
    const result = await eval('this.client.' + method + '(...value)')
      .then((res) => {
        return res;
      })
      .catch((err) => {
        this.logger.error(
          'redis_err: ',
          err,
          'method: ',
          method,
          'value: ',
          value,
        );
        return;
      });
    return result;
  }
}
