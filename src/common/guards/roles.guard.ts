import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredRoles) return true;
    const { user } = context.switchToHttp().getRequest();
    const normalizedRequired = requiredRoles.map(r => r.toUpperCase());
    const userRole = user?.role?.toString().toUpperCase();
    if (!normalizedRequired.includes(userRole)) {
      throw new ForbiddenException("Sizda bu amalni bajarish huquqi yo'q");
    }
    return true;
  }
}
