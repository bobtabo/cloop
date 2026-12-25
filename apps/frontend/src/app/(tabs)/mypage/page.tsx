import { LogoutButton } from '@/features/auth';
import { PageTitle } from '@/shared/components';

/** マイページ（利用設定・ログイン方法などは #140 で作る）。 */
export default function MyPage() {
  return (
    <>
      <PageTitle>マイページ</PageTitle>
      <LogoutButton />
    </>
  );
}
