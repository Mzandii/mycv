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

  async findAll(email: string): Promise<Users[]> {
    return await this.repo.find({ relations: { report: true } });
  }
  async getEveryUser() {
    return await this.repo.find();
  }
  async findOne(id?: number): Promise<Users> {
    if (id === undefined) {
      throw new BadRequestException('Provide id or email');
    }

    const user = await this.repo.findOne({
      where: { id },
      relations: { report: true },
    });

    if (!user) throw new NotFoundException(`User #${id} not found`);
    return user;
  }

  async find(id?: number, email?: string): Promise<Users[]> {
    if (id === undefined && email === undefined) {
      throw new BadRequestException('Provide id or email');
    }

    const user = await this.repo.find({
      where: [{ id }, { email }],
      relations: { report: true },
    });

    if (!user) throw new NotFoundException(`User #${id} / ${email} not found`);
    return user;
  }

  async create(dto: CreateUserDto): Promise<Users> {
    const alreadyExistentUser = await this.repo.findOne({
      where: { email: dto.email },
    });
    if (alreadyExistentUser) {
      throw new BadRequestException('USER EXISTS ALREADY');
    }
    const user = this.repo.create(dto);
    return this.repo.save(user);
  }

  async update(id: number, attrs: UpdateUserDto): Promise<Users> {
    const user = await this.findOne(id);
    Object.assign(user, attrs);
    return this.repo.save(user);
  }

  async remove(id: number): Promise<void> {
    const user = await this.findOne(id);

    await this.repo.softRemove(user);
  }
}
