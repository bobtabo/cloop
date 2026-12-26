import { UserMeVo } from '../../../domain/user/valueobject/user-me-vo';
import type { AuthService } from './auth-service';
import type { AuthMeDto } from './dto/auth-me-dto';

/**
 * ログイン中のユーザー（マイページ上部）。ログイン中のプロバイダーは、いまのログイン状態のもの。
 * アバターは、そのプロバイダーの連携のもの（解除済み・未設定・Amazon は null。ほかのプロバイダーのもので代用しない）。
 */
export class AuthMe {
  constructor(private readonly service: AuthService) {}

  async execute(dto: AuthMeDto): Promise<UserMeVo> {
    const session = await this.service.findSession(dto.token);
    const links = await this.service.findUserProviders(dto.userId);
    const link = links.find((l) => l.provider === session.provider);
    return new UserMeVo(session.provider, link?.avatarUrl ?? null);
  }
}
