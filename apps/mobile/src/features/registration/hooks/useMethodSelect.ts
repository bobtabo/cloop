import { router } from 'expo-router';

/** 登録方法の選択画面のロジック。 */
export function useMethodSelect() {
  return {
    back: () => router.back(),
    openCamera: () => router.push('/items/new/camera'),
    openAlbum: () => router.push('/items/new/album'),
  };
}
