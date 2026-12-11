import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { AppDataSource } from '../config/data-source';
import { User, UserRole } from '../entities/User';
import { UnauthorizedError, ForbiddenError } from '../utils/errors';
import { config } from '../config/env';
import { createLogger } from '../utils/logger';

const logger = createLogger('AuthService');
const userRepository = AppDataSource.getRepository(User);

interface LoginInput {
   email: string;
   password: string;
}

interface TokenPayload {
   userId: number;
   email: string;
   role: UserRole;
}

interface AuthResponse {
   token: string;
   user: {
       id: number;
       email: string;
       name: string;
       company: string | null;
       role: UserRole;
       age: number | null;
       isVerified: boolean;
       isActive: boolean;
       createdAt: Date;
   };
}

export class AuthService {
   // Login user and generate JWT token
   static async login(input: LoginInput): Promise<AuthResponse> {
       const { email, password } = input;

       // 1. Find user by email (include password for comparison)
       const user = await userRepository.findOne({
           where: { email },
           select: {
            id: true,
            email: true,
            name: true, 
            company: true,
            password: true, 
            role: true,
            age: true,
            isActive: true,
            isVerified: true,
            createdAt: true
           }
       });

       if (!user) {
           logger.warn('Login attempt with non-existent email', { email });
           throw new UnauthorizedError('Invalid email or password');
       }
       // 2. Check if email is verified
        if (!user.isVerified) {
        logger.warn('Login attempt for unverified account', { email });
        throw new UnauthorizedError('Please verify your email address before logging in. Check your inbox for the verification link.');
        }

        // 3. Blocking disabled accounts
       if (!user.isActive) {
       logger.warn('Login attempt for inactive account', { email });
       throw new ForbiddenError('Your account has been disabled by an administrator.');
        }

       // 4. Compare passwords with bcrypt
       const isPasswordValid = await bcrypt.compare(password, user.password);

       if (!isPasswordValid) {
           logger.warn('Login attempt with wrong password', { email });
           throw new UnauthorizedError('Invalid email or password');
       }

       // 5. Generate JWT token (includes role)
       const tokenPayload: TokenPayload = {
           userId: user.id,
           email: user.email,
           role: user.role,
       };

       const token = jwt.sign(tokenPayload, config.jwt.secret, {
           expiresIn: config.jwt.expiresIn,
       });

       logger.info('User logged in successfully', { userId: user.id, email, role: user.role });

       // 6. Return token and user data (without password)
       return {
           token,
           user: {
               id: user.id,
               email: user.email,
               name: user.name,
               company: user.company,
               role: user.role,
               age: user.age,
               isVerified: user.isVerified,
               isActive: user.isActive,
               createdAt: user.createdAt,
           },
       };
   }

   // Verify JWT token and return decoded payload
   static async verifyToken(token: string): Promise<TokenPayload> {
       try {
           const decoded = jwt.verify(token, config.jwt.secret) as TokenPayload;
           return decoded;
       } catch (error) {
           if (error instanceof Error && error.name === 'TokenExpiredError') {
               throw new UnauthorizedError('Token has expired');
           }
           if (error instanceof Error && error.name === 'JsonWebTokenError') {
               throw new UnauthorizedError('Invalid token');
           }
           throw new UnauthorizedError('Authentication failed');
       }
   }

   // Get user from token (useful for getting full user data)
   static async getUserFromToken(token: string): Promise<User> {
       const decoded = await this.verifyToken(token);

       const user = await userRepository.findOne({
           where: { id: decoded.userId },
           select: {
            id: true,
            email: true,
            name: true, 
            company: true,
            role: true,
            age: true,
            isVerified: true,
            isActive: true,
            createdAt: true
           }
       });

       if (!user) {
           throw new UnauthorizedError('User not found');
       }

       if (!user.isActive) {
           throw new ForbiddenError('Your account has been disabled by an administrator.');
       }

       return user;
   }
}
