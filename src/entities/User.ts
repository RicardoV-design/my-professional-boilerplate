import { 
    Entity, 
    PrimaryGeneratedColumn, 
    Column, 
    CreateDateColumn, 
    UpdateDateColumn,
    OneToMany, 
    Index
} from 'typeorm';
import { Task } from './Task';

export type UserRole = 'Admin' | 'User';

@Entity('users')
@Index(['verificationToken'], { unique: true })
@Index(['resetPasswordToken'], { unique: true })
export class User {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column({ length: 100 })
    name!: string;

    @Column({ length: 100, unique: true })
    email!: string;

    @Column({ type: 'varchar', length: 100, nullable: true,})
    company!: string | null;

    @Column({ length: 255, select: false })
    password!: string;

    @Column({ length: 20, default: 'User' })
    role!: UserRole;

    @Column({ default: true })
    isActive!: boolean;

    // === EMAIL VERIFICATION FIELDS ===
  
    @Column({ default: false })
    isVerified!: boolean;

    @Column({ type: 'varchar', length: 255, nullable: true, select: false })
    verificationToken!: string | null;

    @Column({ type: 'datetime', nullable: true })
    verificationTokenExpiry!: Date | null;

   // === PASSWORD RESET FIELDS ===
  
    @Column({ type: 'varchar', length: 255, nullable: true, select: false })
    resetPasswordToken!: string | null;

    @Column({ type: 'datetime', nullable: true })
    resetPasswordExpiry!: Date | null;

    @Column({ type: 'int', nullable: true })
    age!: number | null;

    // === RELATIONS ===
    @OneToMany(() => Task, (task) => task.assignee)
    tasks!: Task[];

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;
}
