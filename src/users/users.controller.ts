import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  SerializeOptions,
  StandardSchemaSerializerInterceptor,
  UseInterceptors,
} from '@nestjs/common';
import { UsersService } from './users.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { userSchemaResponse } from './schemas/user.schema.js';
import { userAdminSchemaResponse } from './schemas/user.admin.schema.js';

@Controller('users/auth/')
@UseInterceptors(StandardSchemaSerializerInterceptor)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  findAll(@Query('email') email: string) {
    return this.usersService.findAll(email);
  }

  @Get('getall')
  getEveryUser() {
    return this.usersService.getEveryUser();
  }

  @Post('/signup')
  create(@Body() dto: CreateUserDto) {
    console.log('FROM CONTROLLER: INCOMING REQUEST');
    return this.usersService.create(dto);
  }

  @Get(':id')
  @SerializeOptions({
    //  schema: userSchemaResponse,
    schema: userAdminSchemaResponse,
  })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() attrs: UpdateUserDto) {
    return this.usersService.update(id, attrs);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT) // 204 — no response body on delete
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.remove(id);
  }
}
