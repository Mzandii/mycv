import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Users } from './entities/users.entity.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(Users) private readonly repo: Repository<Users>,
  ) {}

  async findByEmail(email: string) {
    return this.repo.findOne({
      where: { email },
    });
  }
  // async setRefreshTokenHash(userId: string, hash: string | null) {
  //   await this.repo.update(userId, { refreshTokenHash: hash });
  // }
  async findByUsername(username: string) {
    return this.repo.findOne({
      where: { username },
    });
  }

  async findByEmailOrUsername(identifier: string) {
    return this.repo
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.email = :identifier', { identifier })
      .orWhere('user.username = :identifier', { identifier })
      .getOne();
  }

  async findById(id: string) {
    return this.repo.findOne({
      where: { id },
    });
  }

  async create(dto: Partial<Users>): Promise<Users> {
    const alreadyExistentUser = await this.repo.findOne({
      where: { email: dto.email },
    });
    if (alreadyExistentUser) {
      throw new BadRequestException('USER EXISTS ALREADY');
    }
    const user = this.repo.create(dto);
    return this.repo.save(user);
  }
}
