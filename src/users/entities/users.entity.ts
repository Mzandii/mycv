import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Reports } from '#src/reports/entities/report.entity.js';

@Entity()
export class Users {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @CreateDateColumn()
  date: Date;

  @OneToMany(() => Reports, (report) => report.user)
  report: Reports[];
}
