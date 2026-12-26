import type { AuthService } from './auth-service';
import type { AuthLogoutDto } from './dto/auth-logout-dto';

/** ログアウト。そのログイン状態を消す。 */
export class AuthLogout {
  constructor(private readonly service: AuthService) {}

  async execute(dto: AuthLogoutDto): Promise<void> {
    await this.service.endSession(dto.token);
  }
}
