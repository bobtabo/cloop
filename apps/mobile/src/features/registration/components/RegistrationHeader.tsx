import { ScreenHeader } from '@/shared/components';

/** アイテム登録の各画面のヘッダー（戻る・画面名）。 */
export function RegistrationHeader({ onBack }: { onBack: () => void }) {
  return <ScreenHeader title="アイテム登録" onBack={onBack} />;
}
