import type { AuthService } from './auth-service';
import type { AuthLoginDto } from './dto/auth-login-dto';

/** ログイン状態の保存（ログインの後半）。認可サーバーが発行した JWT を、ログイン状態として保存する。 */
export class AuthLogin {
  constructor(private readonly service: AuthService) {}

  async execute(dto: AuthLoginDto): Promise<void> {
    await this.service.startSession(dto.userId, dto.token, dto.provider, this.service.now());
    this.service.logger.info('login', { user_id: dto.userId, provider: dto.provider, is_new_user: dto.isNewUser });
  }
}
