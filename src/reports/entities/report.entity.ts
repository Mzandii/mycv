import { Users } from '#src/users/entities/users.entity.js';
import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity()
export class Reports {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  content: string;

  @CreateDateColumn()
  date: Date;

  @ManyToOne(() => Users, (user) => user.report)
  user: Users;
}
