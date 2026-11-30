import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthProgressService, AuthUser } from './auth-progress.service';

type AuthenticatedRequest = {
  headers: Record<string, string | string[] | undefined>;
  user?: AuthUser;
};

@Injectable()
export class UserAuthGuard implements CanActivate {
  constructor(private readonly auth: AuthProgressService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authorization = request.headers.authorization;

    if (typeof authorization !== 'string' || !authorization.startsWith('Bearer ')) {
      throw new UnauthorizedException('Cần token người dùng hợp lệ.');
    }

    const token = authorization.slice(7).trim();
    if (!/^[0-9a-f]{64}$/i.test(token)) {
      throw new UnauthorizedException('Cần token người dùng hợp lệ.');
    }

    request.user = await this.auth.authenticate(token);
    return true;
  }
}
