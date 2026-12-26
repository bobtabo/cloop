import { UserMeVo } from '../../../domain/user/valueobject/user-me-vo';
import type { UserMeDto } from './dto/user-me-dto';
import type { UserService } from './user-service';

/**
 * ログイン中のユーザー（マイページ上部）。アバターは、ログイン中のプロバイダーの連携のもの
 * （解除済み・未設定・Amazon は null。ほかのプロバイダーのもので代用しない）。
 */
export class UserMe {
  constructor(private readonly service: UserService) {}

  async execute(dto: UserMeDto): Promise<UserMeVo> {
    const links = await this.service.findUserProviders(dto.userId);
    const link = links.find((l) => l.provider === dto.loginProvider);
    return new UserMeVo(dto.loginProvider, link?.avatarUrl ?? null);
  }
}
