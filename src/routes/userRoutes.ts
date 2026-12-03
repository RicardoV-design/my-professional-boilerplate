import { Router } from 'express';
import { UserController } from '../controllers/userController';
import { validate } from '../middleware/validate';
import { 
    updateUserSchema, 
    idParamSchema,
} from '../dto/user.dto';
import { asyncHandler } from '../utils/asyncHandler';
import { authMiddleware, requireAdmin } from '../middleware/auth';

export const userRoutes = Router();

// Protect all User Management routes (must be logged in + Admin)
userRoutes.use(authMiddleware, requireAdmin);

userRoutes.get('/', asyncHandler(UserController.getAll));

userRoutes.get('/:id', validate(idParamSchema, 'params'), asyncHandler(UserController.getById));

userRoutes.post('/', asyncHandler(UserController.createByAdmin));

userRoutes.patch('/:id/role', validate(idParamSchema, 'params'), asyncHandler(UserController.updateRole));

userRoutes.patch('/:id/status', validate(idParamSchema, 'params'), asyncHandler(UserController.updateStatus));

userRoutes.put('/:id', validate(idParamSchema, 'params'), validate(updateUserSchema), asyncHandler(UserController.update));

userRoutes.delete('/:id', validate(idParamSchema, 'params'), asyncHandler(UserController.delete));
