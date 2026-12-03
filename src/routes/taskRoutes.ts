import { Router } from 'express';
import { TaskController } from '../controllers/taskController';
import { authMiddleware, requireAdmin } from '../middleware/auth';
import { validate } from '../middleware/validate';
import {
    createTaskSchema,
    updateTaskSchema,
    updateTaskStateSchema,
    taskIdParamSchema,
} from '../dto/task.dto';
import { asyncHandler } from '../utils/asyncHandler';

export const taskRoutes = Router();

// All Task routes require authentication
taskRoutes.use(authMiddleware);

taskRoutes.get('/', asyncHandler(TaskController.getAll));

taskRoutes.post('/', validate(createTaskSchema), asyncHandler(TaskController.create));

taskRoutes.post('/summarize', asyncHandler(TaskController.summarize));

taskRoutes.patch('/:id', validate(taskIdParamSchema, 'params'), validate(updateTaskSchema), asyncHandler(TaskController.update));

taskRoutes.patch('/:id/state', requireAdmin, validate(taskIdParamSchema, 'params'), validate(updateTaskStateSchema), asyncHandler(TaskController.updateState));
