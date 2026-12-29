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
  UpdateDateColumn,
} from 'typeorm';
import { Reports } from '#src/reports/entities/report.entity.js';
import { AfterSoftRemove } from 'typeorm/browser';

@Entity()
export class Users {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column({ unique: true, nullable: true })
  username: string | null;

  @Column({ nullable: true, select: false })
  passwordHash: string | null;

  @Column({ nullable: true })
  refreshTokenHash: string | null;

  @Column({ default: true })
  isActive: boolean;

  @Column({ default: 'user' })
  role: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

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
