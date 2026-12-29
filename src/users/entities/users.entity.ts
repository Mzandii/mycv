// src/users/entities/users.entity.ts
import {
  AfterInsert,
  AfterRemove,
  AfterUpdate,
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Reports } from '#src/reports/entities/report.entity.js';
import { RefreshToken } from '#src/auth/entities/refresh-token.entity.js';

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

  @OneToMany(() => RefreshToken, (token) => token.user)
  refreshTokens: RefreshToken[];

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
    console.log('A NEW RECORD REMOVED FROM THE DATABASE', this.id);
  }

  @AfterUpdate()
  logUpdate() {
    console.log('A NEW RECORD UPDATED FROM THE DATABASE', this.id);
  }
}
