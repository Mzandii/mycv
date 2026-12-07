import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Reports } from './entities/report.entity.js';

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(Reports) private readonly repo: Repository<Reports>,
  ) {}

  findAll(): Promise<Reports[]> {
    return this.repo.find({ relations: { user: true } });
  }

  async findOne(id: number): Promise<Reports> {
    const report = await this.repo.findOne({
      where: { id },
      relations: { user: true },
    });
    if (!report) throw new NotFoundException(`Report #${id} not found`);
    return report;
  }

  create(dto: Partial<Reports>): Promise<Reports> {
    const report = this.repo.create(dto);
    return this.repo.save(report);
  }

  async update(id: number, dto: Partial<Reports>): Promise<Reports> {
    const report = await this.findOne(id);
    Object.assign(report, dto);
    return this.repo.save(report);
  }

  async remove(id: number): Promise<void> {
    const report = await this.findOne(id);
    await this.repo.remove(report);
  }
}
