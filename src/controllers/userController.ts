import { Request, Response } from 'express';
import { UserService } from '../services/userService';
import { UserRole } from '../entities/User';
import { BadRequestError, UnauthorizedError } from '../utils/errors';
import { sendSuccess, sendCreated, sendNoContent, sendPaginated, createPaginationMeta } from '../utils/response';
import { createLogger } from '../utils/logger';

const logger = createLogger('UserController');
const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

export class UserController {
    static async getAll(req: Request, res: Response) {
        if (req.query.page || req.query.limit) {
        const { page = 1, limit = 10, sort = 'createdAt', order = 'DESC' } = req.query;
        
        const [users, total] = await UserService.findAll({
            page: Number(page),
            limit: Number(limit),
            sort: sort as string,
            order: order as 'ASC' | 'DESC',
        });
        
        const meta = createPaginationMeta(total, Number(page), Number(limit));
        
        logger.info('Users retrieved (paginated)', { count: total, page, limit });
            return sendPaginated(res, users, meta);
        }

        const users = await UserService.findAllForAdmin();
        logger.info('Users retrieved for admin directory', { count: users.length });
        sendSuccess(res, users, 'Users retrieved successfully');
    }

    static async getById(req: Request, res: Response) {
        const id = Number(req.params.id);
        const user = await UserService.findById(id);
        
        logger.info('User retrieved', { userId: id });
        sendSuccess(res, user);
    }

    static async create(req: Request, res: Response) {
        const user = await UserService.create(req.body);
        
        logger.info('User created', { userId: user.id, email: user.email });
        sendCreated(res, user, 'User created successfully');
    }

// POST /api/users (Admin User Management: Add User)
    static async createByAdmin(req: Request, res: Response) {
        const { name, email, password, role, age, company } = req.body;

        if (!name || typeof name !== 'string' || name.trim().length < 2) {
            throw new BadRequestError('Name is required (at least 2 characters)');
        }
        if (!email || typeof email !== 'string' || !email.includes('@')) {
            throw new BadRequestError('A valid email address is required');
        }
        if (!password || typeof password !== 'string' || !PASSWORD_REGEX.test(password)) {
            throw new BadRequestError('Password must be at least 8 characters and include a letter and a number');
        }

        const assignedRole: UserRole = role === 'Admin' ? 'Admin' : 'User';
        const parsedAge = age !== undefined && age !== null && age !== '' ? Number(age) : null;

        if (parsedAge !== null && (Number.isNaN(parsedAge) || parsedAge < 0)) {
            throw new BadRequestError('Age must be a valid positive number');
        }

        const user = await UserService.createByAdmin({
            name,
            email,
            password,
            company,
            role: assignedRole,
            age: parsedAge,
        });

        logger.info('Admin created user', {
            adminId: req.user?.userId,
            userId: user.id,
            role: user.role,
        });
        sendCreated(res, user, 'User created successfully');
    }

    // PATCH /api/users/:id/role
    static async updateRole(req: Request, res: Response) {
        if (!req.user) {
            throw new UnauthorizedError('Authentication required');
        }

        const targetId = Number(req.params.id);
        const { role } = req.body;

        if (Number.isNaN(targetId)) {
            throw new BadRequestError('Invalid user ID');
        }
        if (role !== 'Admin' && role !== 'User') {
            throw new BadRequestError('Role must be either Admin or User');
        }

        const user = await UserService.updateRole(targetId, req.user.userId, role);

        logger.info('Admin updated user role', {
            adminId: req.user.userId,
            targetId,
            role,
        });
        sendSuccess(res, user, 'User role updated successfully');
    }

    // PATCH /api/users/:id/status
    static async updateStatus(req: Request, res: Response) {
        if (!req.user) {
            throw new UnauthorizedError('Authentication required');
        }

        const targetId = Number(req.params.id);
        const { isActive } = req.body;

        if (Number.isNaN(targetId)) {
            throw new BadRequestError('Invalid user ID');
        }
        if (typeof isActive !== 'boolean') {
            throw new BadRequestError('isActive must be a boolean');
        }

        const user = await UserService.updateStatus(targetId, req.user.userId, isActive);

        logger.info('Admin updated user status', {
            adminId: req.user.userId,
            targetId,
            isActive,
        });
        sendSuccess(res, user, isActive ? 'User enabled successfully' : 'User disabled successfully');
    }

    static async update(req: Request, res: Response) {
        const id = Number(req.params.id);
        const user = await UserService.update(id, req.body);
        
        logger.info('User updated', { userId: id });
        sendSuccess(res, user, 'User updated successfully');
    }

    static async delete(req: Request, res: Response) {
        const id = Number(req.params.id);
        await UserService.delete(id);
        
        logger.info('User deleted', { userId: id });
        sendNoContent(res);
    }
}
