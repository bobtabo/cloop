import { SessionVo } from '../../../domain/user/valueobject/session-vo';
import type { AuthService } from './auth-service';
import type { AuthAuthenticateDto } from './dto/auth-authenticate-dto';

/**
 * ログイン状態の確認（認証が要る API のたび）。届いた JWT のログイン状態を探し、有効期限を延ばす。
 * 無い（ログアウト・退会）・期限切れは 401。認可サーバーは呼ばない。
 */
export class AuthAuthenticate {
  constructor(private readonly service: AuthService) {}

  async execute(dto: AuthAuthenticateDto): Promise<SessionVo> {
    const session = await this.service.findSession(dto.token);
    const extended = session.extend(this.service.now());
    if (extended) await this.service.updateSession(session);
    return new SessionVo(session.userId, extended);
  }
}
