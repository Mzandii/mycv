import {
  AfterInsert,
  AfterRemove,
  AfterUpdate,
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Reports } from '#src/reports/entities/report.entity.js';
import { AfterSoftRemove } from 'typeorm/browser';

@Entity()
export class Users {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  email: string;

  @Column({ select: false })
  password: string;

  @CreateDateColumn()
  date: Date;

  @DeleteDateColumn()
  delete: Date;

  @OneToMany(() => Reports, (report) => report.user)
  report: Reports[];

  @AfterInsert()
  logInsert() {
    console.log('FROM ENTITY: A NEW RECORD ADDED TO THE DATABASE', this.id);
  }

  @AfterRemove()
  logRemove() {
    console.log('A NEW REVORD REMOVED FROM THE DATABASE', this.id);
  }
  @AfterSoftRemove()
  logSoftRemove() {
    console.log('A NEW REVORD REMOVED FROM THE DATABASE', this.id);
  }

  @AfterUpdate()
  logUpdate() {
    console.log('A NEW REVORD UPDATED FROM THE DATABASE', this.id);
  }
}
