import { UseGuards, applyDecorators } from '@nestjs/common';
import { JwtAuthGuard } from '../jwt-auth.guard';

/**
 * Decorator to apply JWT authentication guard to routes
 * Usage: @JwtAuth() on controller methods or classes
 */
export const JwtAuth = () => applyDecorators(UseGuards(JwtAuthGuard));