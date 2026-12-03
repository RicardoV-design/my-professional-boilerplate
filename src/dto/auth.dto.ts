import Joi from 'joi';

export const loginSchema = Joi.object({
   email: Joi.string()
       .email({ tlds: { allow: false } })
       .required()
       .messages({
           'string.email': 'Please provide a valid email address',
           'any.required': 'Email is required',
       }),

    age: Joi.number()
        .integer()
        .min(1)
        .max(120)
        .optional()
        .allow(null),

    password: Joi.string()
       .min(8)
       .max(50)
       .required()
       .messages({
           'string.min': 'Password must be at least 8 characters',
           'any.required': 'Password is required',
       }),
});
