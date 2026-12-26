import type { ProviderLinkVo } from '../../../domain/user/valueobject/provider-link-vo';
import type { ProviderListDto } from './dto/provider-list-dto';
import type { ProviderService } from './provider-service';

/** プロバイダーの連携の状態（マイページ）。 */
export class ProviderList {
  constructor(private readonly service: ProviderService) {}

  execute(dto: ProviderListDto): Promise<ProviderLinkVo[]> {
    return this.service.toLinkVos(dto.userId, dto.token);
  }
}
