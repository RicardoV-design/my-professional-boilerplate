import Joi from 'joi';

export const createTaskSchema = Joi.object({
    title: Joi.string()
        .trim()
        .min(2)
        .max(140)
        .required()
        .messages({
            'string.min': 'Title must be at least 2 characters',
            'string.max': 'Title must not exceed 140 characters',
            'any.required': 'Title is required (2-140 characters)',
        }),

    description: Joi.string()
        .trim()
        .max(2000)
        .allow('', null)
        .optional(),

    priority: Joi.string()
        .valid('Low', 'Medium', 'High')
        .default('Medium')
        .messages({
            'any.only': 'Priority must be Low, Medium, or High',
        }),

    dueDate: Joi.string()
        .allow('', null)
        .optional(),

    assigneeId: Joi.number()
        .integer()
        .positive()
        .allow(null)
        .optional(),
});

export const updateTaskSchema = Joi.object({
    title: Joi.string().trim().min(2).max(140),
    description: Joi.string().trim().max(2000).allow('', null),
    priority: Joi.string().valid('Low', 'Medium', 'High'),
    dueDate: Joi.string().allow('', null),
    status: Joi.string().valid('Pending', 'Done'),
    assigneeId: Joi.number().integer().positive(),
}).min(1);

export const updateTaskStateSchema = Joi.object({
    isDisabled: Joi.boolean()
        .required()
        .messages({
            'boolean.base': 'isDisabled must be a boolean',
            'any.required': 'isDisabled is required',
        }),
});

export const taskIdParamSchema = Joi.object({
    id: Joi.number().integer().positive().required(),
});
