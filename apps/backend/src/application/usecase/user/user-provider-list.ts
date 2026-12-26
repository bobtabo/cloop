import type { ProviderLinkVo } from '../../../domain/user/valueobject/provider-link-vo';
import type { UserProviderListDto } from './dto/user-provider-list-dto';
import type { UserService } from './user-service';

/** 認証プロバイダーの連携の状態（マイページ）。 */
export class UserProviderList {
  constructor(private readonly service: UserService) {}

  async execute(dto: UserProviderListDto): Promise<ProviderLinkVo[]> {
    return this.service.toLinkVos(await this.service.findUserProviders(dto.userId), dto.loginProvider);
  }
}
