import type { UserExistDto } from './dto/user-exist-dto';
import type { UserService } from './user-service';

/** ユーザーがいるかを確かめる（いなければ退会済みとして 401）。 */
export class UserExist {
  constructor(private readonly service: UserService) {}

  async execute(dto: UserExistDto): Promise<void> {
    await this.service.findUser(dto.userId);
  }
}
