import {
  AfterInsert,
  AfterRemove,
  AfterUpdate,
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
  email: string;

  @Column()
  password: string;

  @CreateDateColumn()
  date: Date;

  @OneToMany(() => Reports, (report) => report.user)
  report: Reports[];

  @AfterInsert()
  logInsert() {
    console.log('A NEW REVORD ADDED TO THE DATABASE', this.id);
  }

  @AfterRemove()
  logRemove() {
    console.log('A NEW REVORD REMOVED FROM THE DATABASE', this.id);
  }

  @AfterUpdate()
  logUpdate() {
    console.log('A NEW REVORD UPDATED FROM THE DATABASE', this.id);
  }
}
