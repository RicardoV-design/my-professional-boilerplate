import { GoogleGenAI } from '@google/genai';
import { AppDataSource } from '../config/data-source';
import { config } from '../config/env';
import { Task, TaskPriority, TaskStatus } from '../entities/Task';
import { User, UserRole } from '../entities/User';
import { ForbiddenError, InternalError, NotFoundError } from '../utils/errors';
import { createLogger } from '../utils/logger';

const logger = createLogger('TaskService');
const taskRepository = AppDataSource.getRepository(Task);
const userRepository = AppDataSource.getRepository(User);

export interface TaskResponse {
    id: number;
    title: string;
    description: string | null;
    priority: TaskPriority;
    dueDate: string | null;
    status: TaskStatus;
    isDisabled: boolean;
    assigneeId: number;
    assigneeName?: string;
    assigneeRole?: UserRole;
    createdAt: Date;
}

export interface TaskAiSummary {
    model: string;
    taskCount: number;
    generatedAt: string;
    overview: string;
    priorityFocus: string[];
    nextStepIdeas: string[];
}

const formatTask = (task: Task): TaskResponse => ({
    id: task.id,
    title: task.title,
    description: task.description,
    priority: task.priority,
    dueDate: task.dueDate,
    status: task.status,
    isDisabled: task.isDisabled,
    assigneeId: task.assigneeId,
    assigneeName: task.assignee?.name,
    assigneeRole: task.assignee?.role,
    createdAt: task.createdAt,
});

export class TaskService {
    // Admin sees all tasks; regular Users see only their own active tasks
    static async findAll(userId: number, role: UserRole): Promise<TaskResponse[]> {
        const tasks = await taskRepository.find({
            where: role === 'Admin' ? {} : { assigneeId: userId, isDisabled: false },
            relations: { assignee: true },
            order: { createdAt: 'DESC' },
        });

        return tasks.map(formatTask);
    }

    // Create a new task (Admin can assign to any user; regular User assigns to self)
    static async create(
        requesterId: number,
        requesterRole: UserRole,
        data: {
            title: string;
            description?: string | null;
            priority?: TaskPriority;
            dueDate?: string | null;
            assigneeId?: number | null;
        }
    ): Promise<TaskResponse> {
        const targetAssigneeId =
            requesterRole === 'Admin' && data.assigneeId ? data.assigneeId : requesterId;

        const assignee = await userRepository.findOne({ where: { id: targetAssigneeId } });
        if (!assignee) {
            throw new NotFoundError('User', targetAssigneeId);
        }

        const task = taskRepository.create({
            title: data.title.trim(),
            description: data.description?.trim() ? data.description.trim() : null,
            priority: data.priority ?? 'Medium',
            dueDate: data.dueDate?.trim() ? data.dueDate.trim() : null,
            status: 'Pending',
            isDisabled: false,
            assigneeId: targetAssigneeId,
        });

        const saved = await taskRepository.save(task);
        const fullTask = await taskRepository.findOneOrFail({
            where: { id: saved.id },
            relations: { assignee: true },
        });

        logger.info('Task created', {
            taskId: saved.id,
            createdBy: requesterId,
            assigneeId: targetAssigneeId,
        });

        return formatTask(fullTask);
    }

    // Update task status or fields (Admin can update any; User can only update own active tasks)
    static async update(
        taskId: number,
        requesterId: number,
        requesterRole: UserRole,
        data: Partial<{
            title: string;
            description: string | null;
            priority: TaskPriority;
            dueDate: string | null;
            status: TaskStatus;
            assigneeId: number;
        }>
    ): Promise<TaskResponse> {
        const task = await taskRepository.findOne({
            where: { id: taskId },
            relations: { assignee: true },
        });

        if (!task) {
            throw new NotFoundError('Task', taskId);
        }

        if (requesterRole !== 'Admin') {
            if (task.assigneeId !== requesterId || task.isDisabled) {
                throw new ForbiddenError('You are not allowed to modify this task');
            }
        }

        if (data.title !== undefined) task.title = data.title.trim();
        if (data.description !== undefined) {
            task.description = data.description?.trim() ? data.description.trim() : null;
        }
        if (data.priority !== undefined) task.priority = data.priority;
        if (data.dueDate !== undefined) {
            task.dueDate = data.dueDate?.trim() ? data.dueDate.trim() : null;
        }
        if (data.status !== undefined) task.status = data.status;

        if (requesterRole === 'Admin' && data.assigneeId !== undefined) {
            const newAssignee = await userRepository.findOne({ where: { id: data.assigneeId } });
            if (!newAssignee) {
                throw new NotFoundError('User', data.assigneeId);
            }
            task.assigneeId = data.assigneeId;
            task.assignee = newAssignee;
        }

        const updated = await taskRepository.save(task);
        logger.info('Task updated', { taskId: updated.id, byUser: requesterId });

        return formatTask(updated);
    }

    // Admin only: Disable or Enable a task
    static async updateState(taskId: number, isDisabled: boolean): Promise<TaskResponse> {
        const task = await taskRepository.findOne({
            where: { id: taskId },
            relations: { assignee: true },
        });

        if (!task) {
            throw new NotFoundError('Task', taskId);
        }

        task.isDisabled = isDisabled;
        const updated = await taskRepository.save(task);

        logger.info('Task state updated', { taskId: updated.id, isDisabled });
        return formatTask(updated);
    }
// Summarize tasks with Google AI (Admin: all tasks; User: own active tasks)
    static async summarizeTasks(currentUser: {
        userId: number;
        role: UserRole;
    }): Promise<TaskAiSummary> {
        const isAdmin = currentUser.role === 'Admin';

        const tasks = await taskRepository.find({
            where: isAdmin ? {} : { assigneeId: currentUser.userId, isDisabled: false },
            relations: { assignee: true },
            order: { createdAt: 'DESC' },
        });

        const generatedAt = new Date().toISOString();
        const model = config.gemini.model;

        if (tasks.length === 0) {
            return {
                model,
                taskCount: 0,
                generatedAt,
                overview: isAdmin
                    ? 'There are currently no tasks in the workspace.'
                    : 'You currently have no active tasks assigned to you.',
                priorityFocus: [],
                nextStepIdeas: ['Create a new task to start tracking your work.'],
            };
        }

        if (!config.gemini.apiKey) {
            throw new InternalError('GEMINI_API_KEY is not configured on the server.');
        }

        const ai = new GoogleGenAI({ apiKey: config.gemini.apiKey });

        const taskLines = tasks.map((t) => ({
            id: t.id,
            title: t.title,
            description: t.description || '',
            priority: t.priority,
            status: t.status,
            isDisabled: t.isDisabled,
            dueDate: t.dueDate ? String(t.dueDate).slice(0, 10) : 'No due date',
            assignee: t.assignee?.name || `User #${t.assigneeId}`,
        }));

        const prompt = [
            `Today is ${new Date().toISOString().slice(0, 10)}.`,
            `Current user role: ${currentUser.role}.`,
            `Summarize these ${tasks.length} tasks:`,
            JSON.stringify(taskLines),
        ].join('\n');

        let rawText: string | undefined;
        try {
            const response = await ai.models.generateContent({
                model,
                contents: prompt,
                config: {
                    temperature: 0.3,
                    systemInstruction:
                        'You are a concise task management assistant. Keep overview to 2-3 sentences. List the most urgent or high-priority pending tasks with due dates in priorityFocus (max 4 items). Provide 3-4 concrete, actionable steps in nextStepIdeas.',
                    responseMimeType: 'application/json',
                    responseJsonSchema: {
                        type: 'object',
                        properties: {
                            overview: { type: 'string' },
                            priorityFocus: {
                                type: 'array',
                                items: { type: 'string' },
                            },
                            nextStepIdeas: {
                                type: 'array',
                                items: { type: 'string' },
                            },
                        },
                        required: ['overview', 'priorityFocus', 'nextStepIdeas'],
                    },
                },
            });
            rawText = response.text?.trim();
        } catch (error) {
            logger.error('Gemini task summary failed', {
                userId: currentUser.userId,
                model,
                error,
            });
            throw new InternalError('Failed to generate AI task summary');
        }

        if (!rawText) {
            throw new InternalError('Gemini returned an empty summary.');
        }

        let parsed: {
            overview?: string;
            priorityFocus?: string[];
            nextStepIdeas?: string[];
        };
        try {
            const cleaned = rawText
                .replace(/^```json\s*/i, '')
                .replace(/```$/i, '')
                .trim();
            parsed = JSON.parse(cleaned);
        } catch {
            parsed = {
                overview: rawText,
                priorityFocus: [],
                nextStepIdeas: [],
            };
        }

        logger.info('AI task summary generated', {
            userId: currentUser.userId,
            role: currentUser.role,
            taskCount: tasks.length,
            model,
        });

        return {
            model,
            taskCount: tasks.length,
            generatedAt,
            overview: parsed.overview || 'Summary generated.',
            priorityFocus: Array.isArray(parsed.priorityFocus) ? parsed.priorityFocus : [],
            nextStepIdeas: Array.isArray(parsed.nextStepIdeas) ? parsed.nextStepIdeas : [],
        };
    }
}
