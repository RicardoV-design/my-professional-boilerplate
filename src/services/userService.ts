import { AppDataSource } from '../config/data-source';
import { User, UserRole } from '../entities/User';
import { NotFoundError, ConflictError, BadRequestError, ForbiddenError } from '../utils/errors';
import bcrypt from 'bcrypt';
import { createLogger } from '../utils/logger';

const logger = createLogger('UserService');
const userRepository = AppDataSource.getRepository(User);

interface FindAllOptions {
    page: number;
    limit: number;
    sort: string;
    order: 'ASC' | 'DESC';
}

const safeUserSelect = {
    id: true,
    name: true,
    email: true,
    company: true,
    role: true,
    isActive: true,
    isVerified: true,
    age: true,
    createdAt: true,
    updatedAt: true,
} as const;

export class UserService {
    static async findAll(options: FindAllOptions): Promise<[User[], number]> {
        const { page, limit, sort, order } = options;
        const skip = (page - 1) * limit;
        
        return userRepository.findAndCount({
            select: safeUserSelect,
            order: { [sort]: order },
            skip,
            take: limit,
        });
    }

    // Admin User Management: Get all users for the directory table
    static async findAllForAdmin(): Promise<User[]> {
        return userRepository.find({
            select: safeUserSelect,
            order: { id: 'ASC' },
        });
    }

    static async findById(id: number): Promise<User> {
        const user = await userRepository.findOne({
            where: { id },
            select: safeUserSelect,
        });
        
        if (!user) {
            throw new NotFoundError('User', id);
        }
        
        return user;
    }

    static async create(data: { 
        name: string; 
        email: string; 
        password: string; 
        age?: number | null;
        company?: string | null;
    }): Promise<User> {
        const email = data.email.trim();
        const existing = await userRepository.findOne({ 
            where: { email } 
        });
        
        
        if (existing) {
            throw new ConflictError('A user with this email already exists');
        }

        const userCount = await userRepository.count();
        const assignedRole: UserRole = userCount === 0 ? 'Admin' : 'User';
        const hashedPassword = await bcrypt.hash(data.password, 10);
        
        const user = userRepository.create({
            name: data.name.trim(),
            email,
            password: hashedPassword,
            age: data.age ?? null,
            company: data.company?.trim() || null,
            role: assignedRole,
            isActive: true,
            isVerified: false,
        });
        
        const savedUser = await userRepository.save(user);
        delete (savedUser as any).password;
        
        logger.info('User created', { userId: savedUser.id, role: savedUser.role });
        return savedUser;
    }

// Admin User Management: Add User (auto-verified)
    static async createByAdmin(data: {
        name: string;
        email: string;
        password: string;
        role: UserRole;
        age?: number | null;
        company?: string | null;
    }): Promise<User> {
        const email = data.email.trim();
        const existing = await userRepository.findOne({ where: { email } });
        
        if (existing) {
            throw new ConflictError('A user with this email already exists');
        }
        
        const hashedPassword = await bcrypt.hash(data.password, 10);
        
        const user = userRepository.create({
            name: data.name.trim(),
            email,
            password: hashedPassword,
            role: data.role,
            age: data.age ?? null,
            company: data.company?.trim() || null,
            isActive: true,
            isVerified: true, // Auto-verified when added by Admin
        });
        
        const savedUser = await userRepository.save(user);
        delete (savedUser as any).password;
        
        logger.info('User created by Admin', { userId: savedUser.id, role: savedUser.role });
        return savedUser;
    }

    // Admin User Management: Change role
    static async updateRole(
        targetId: number,
        currentAdminId: number,
        role: UserRole
    ): Promise<User> {
        if (targetId === currentAdminId) {
            throw new BadRequestError('You cannot change your own role');
        }

        if (role !== 'Admin' && role !== 'User') {
            throw new BadRequestError('Role must be either Admin or User');
        }

        const user = await userRepository.findOne({
            where: { id: targetId },
            select: safeUserSelect,
        });

        if (!user) {
            throw new NotFoundError('User', targetId);
        }

        user.role = role;
        const saved = await userRepository.save(user);
        logger.info('User role updated', { targetId, role, byAdmin: currentAdminId });
        return saved;
    }

    // Admin User Management: Disable / Enable user
    static async updateStatus(
        targetId: number,
        currentAdminId: number,
        isActive: boolean
    ): Promise<User> {
        if (targetId === currentAdminId) {
            throw new BadRequestError('You cannot disable your own account');
        }

        const user = await userRepository.findOne({
            where: { id: targetId },
            select: safeUserSelect,
        });

        if (!user) {
            throw new NotFoundError('User', targetId);
        }

        if (user.role === 'Admin') {
            throw new ForbiddenError('Admin accounts are protected and cannot be disabled');
        }

        user.isActive = isActive;
        const saved = await userRepository.save(user);
        logger.info('User status updated', { targetId, isActive, byAdmin: currentAdminId });
        return saved;
    }

    static async update(id: number, data: Partial<User>): Promise<User> {
        const user = await userRepository.findOne({ where: { id } });
        
        if (!user) {
            throw new NotFoundError('User', id);
        }
        
        if (data.email && data.email !== user.email) {
            const existing = await userRepository.findOne({ 
                where: { email: data.email } 
            });
            
            if (existing) {
                throw new ConflictError('A user with this email already exists');
            }
        }
        
        Object.assign(user, data);
        
        return userRepository.save(user);
    }

    static async delete(id: number): Promise<void> {
        const user = await userRepository.findOne({ where: { id } });
        
        if (!user) {
            throw new NotFoundError('User', id);
        }
        
        await userRepository.remove(user);
    }
}
