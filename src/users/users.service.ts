import { Injectable, NotFoundException } from '@nestjs/common';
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

  findAll(): Promise<Users[]> {
    return this.repo.find({ relations: { report: true } }); // include the user's reports
  }

  async findOne(id: number): Promise<Users> {
    const user = await this.repo.findOne({
      where: { id },
      relations: { report: true }, // eager-load reports
    });
    if (!user) throw new NotFoundException(`User #${id} not found`);
    return user;
  }

  create(dto: CreateUserDto): Promise<Users> {
    const user = this.repo.create(dto); // { name }
    return this.repo.save(user);         // id + date filled by DB/decorators
  }

  async update(id: number, dto: UpdateUserDto): Promise<Users> {
    const user = await this.findOne(id); // 404 if missing
    Object.assign(user, dto);            // merge only allowed fields (name)
    return this.repo.save(user);
  }

  async remove(id: number): Promise<void> {
    const user = await this.findOne(id); // 404 if missing
    await this.repo.remove(user);        // fires subscribers/cascades
  }
}
