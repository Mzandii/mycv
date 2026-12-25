import { Injectable, ConflictException } from '@nestjs/common';

import * as argon2 from 'argon2';
import { UsersService } from '#src/users/users.service.js';
import { RegisterDto } from './dto/register.dto.js';

@Injectable()
export class AuthService {
  constructor(private readonly usersService: UsersService) {}

  async register(dto: RegisterDto) {
    const email = dto.email.trim().toLowerCase();
    const username = dto.username?.trim().toLowerCase();

    const existing = await this.usersService.findByEmail(email);

    if (existing) {
      throw new ConflictException('Unable to register');
    }

    if (username && (await this.usersService.findByUsername(username))) {
      throw new ConflictException('Unable to register');
    }

    const passwordHash = await argon2.hash(dto.password, {
      type: argon2.argon2id,
    });

    const user = await this.usersService.create({
      email,
      username: username ?? null,
      passwordHash,
    });

    return {
      id: user.id,
      email: user.email,
      username: user.username,
    };
  }
}
