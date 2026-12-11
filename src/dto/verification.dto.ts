import Joi from 'joi';

export const registerSchema = Joi.object({
   name: Joi.string()
       .min(2)
       .max(100)
       .required()
       .messages({
           'string.min': 'Name must be at least 2 characters',
           'string.max': 'Name must not exceed 100 characters',
           'any.required': 'Name is required',
       }),

   email: Joi.string()
       .email({ tlds: { allow: false } })
       .required()
       .messages({
           'string.email': 'Please provide a valid email address',
           'any.required': 'Email is required',
       }),

   password: Joi.string()
       .min(8)
       .max(50)
       .pattern(new RegExp('^(?=.*[A-Za-z])(?=.*\\d)'))
       .required()
       .messages({
           'string.min': 'Password must be at least 8 characters',
           'string.pattern.base': 'Password must contain at least one letter and one number',
           'any.required': 'Password is required',
       }),

   age: Joi.number()
       .integer()
       .min(13)
       .max(120)
       .allow(null)
       .optional(),

   company: Joi.string()
        .trim()
        .min(7)
        .max(100)
        .allow('', null)
        .optional()
        .messages({ 
            'string.min': 'Company name must be at least 7 characters',
            'string-max': 'Company must not exceed 20 characters',
           }),
});

export const emailSchema = Joi.object({
   email: Joi.string()
       .email({ tlds: { allow: false } })
       .required()
       .messages({
           'string.email': 'Please provide a valid email address',
           'any.required': 'Email is required',
       }),
});

export const resetPasswordSchema = Joi.object({
   token: Joi.string()
       .required()
       .messages({
           'any.required': 'Reset token is required',
       }),

   newPassword: Joi.string()
       .min(8)
       .max(50)
       .pattern(new RegExp('^(?=.*[A-Za-z])(?=.*\\d)'))
       .required()
       .messages({
           'string.min': 'Password must be at least 8 characters',
           'string.pattern.base': 'Password must contain at least one letter and one number',
           'any.required': 'New password is required',
       }),
});
