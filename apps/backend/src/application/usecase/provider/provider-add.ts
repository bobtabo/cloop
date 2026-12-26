import { AccountAlreadyExistsError } from '../../../domain/user/account-already-exists-error';
import type { ProviderLinkVo } from '../../../domain/user/valueobject/provider-link-vo';
import type { ProviderAddDto } from './dto/provider-add-dto';
import type { ProviderService } from './provider-service';

/**
 * プロバイダーの追加。追加するプロバイダーでの認証を再認証とみなす。
 * - このユーザーに紐付き済み：何もせず成功
 * - 別のユーザーに紐付いている・同じ種類のプロバイダーがある：409
 */
export class ProviderAdd {
  constructor(private readonly service: ProviderService) {}

  async execute(dto: ProviderAddDto): Promise<ProviderLinkVo> {
    if ((await this.service.assertLinkable(dto.userId, dto.identity)) === 'linkable') {
      try {
        await this.service.link(dto.userId, dto.identity);
        this.service.logger.info('provider_linked', { user_id: dto.userId, provider: dto.identity.provider });
      } catch (error) {
        if (!(error instanceof AccountAlreadyExistsError)) throw error;
        // 同時に追加された：もう一度確かめ、どちらの制約に当たったかで返す
        if ((await this.service.assertLinkable(dto.userId, dto.identity)) === 'linkable') throw error;
      }
    }
    const links = await this.service.toLinkVos(dto.userId, dto.token);
    return links.find((link) => link.provider === dto.identity.provider)!;
  }
}
