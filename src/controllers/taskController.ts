import { Request, Response } from 'express';
import { TaskService } from '../services/taskService';
import { UnauthorizedError } from '../utils/errors';
import { sendSuccess, sendCreated } from '../utils/response';
import { createLogger } from '../utils/logger';

const logger = createLogger('TaskController');

export class TaskController {
    // GET /api/tasks
    static async getAll(req: Request, res: Response) {
        if (!req.user) {
            throw new UnauthorizedError('Authentication required');
        }

        const tasks = await TaskService.findAll(req.user.userId, req.user.role);
        logger.info('Tasks retrieved', { userId: req.user.userId, count: tasks.length });
        sendSuccess(res, tasks, 'Tasks retrieved successfully');
    }

    // POST /api/tasks
    static async create(req: Request, res: Response) {
        if (!req.user) {
            throw new UnauthorizedError('Authentication required');
        }

        const task = await TaskService.create(req.user.userId, req.user.role, req.body);
        sendCreated(res, task, 'Task created successfully');
    }

// POST /api/tasks/summarize
    static async summarize(req: Request, res: Response) {
        if (!req.user) {
            throw new UnauthorizedError('Authentication required');
        }

        const summary = await TaskService.summarizeTasks({
            userId: req.user.userId,
            role: req.user.role,
        });
        logger.info('Task summary generated', {
            userId: req.user.userId,
            role: req.user.role,
            taskCount: summary.taskCount,
        });
        sendSuccess(res, summary, 'Task summary generated successfully');
    }

    // PATCH /api/tasks/:id
    static async update(req: Request, res: Response) {
        if (!req.user) {
            throw new UnauthorizedError('Authentication required');
        }

        const taskId = Number(req.params.id);
        const task = await TaskService.update(taskId, req.user.userId, req.user.role, req.body);
        sendSuccess(res, task, 'Task updated successfully');
    }

    // PATCH /api/tasks/:id/state (Admin only)
    static async updateState(req: Request, res: Response) {
        const taskId = Number(req.params.id);
        const { isDisabled } = req.body;

        const task = await TaskService.updateState(taskId, isDisabled);
        sendSuccess(
            res,
            task,
            isDisabled ? 'Task disabled successfully' : 'Task enabled successfully'
        );
    }
}
