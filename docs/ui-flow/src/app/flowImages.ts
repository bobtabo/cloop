/** `public/flow/*.png` をルートから配信。`BASE_URL` でサブパスデプロイにも対応。 */
function flowAsset(file: string): string {
  return `${import.meta.env.BASE_URL}flow/${file}`;
}

export const flowImages = {
  splash: flowAsset("splash.png"),
  login: flowAsset("login.png"),
  home: flowAsset("home.png"),
  closet: flowAsset("closet.png"),
  history: flowAsset("history.png"),
  mypage: flowAsset("mypage.png"),
  itemDetail: flowAsset("item-detail.png"),
  itemEditDialog: flowAsset("item-edit-dialog.png"),
  itemSearching: flowAsset("item-searching.png"),
  itemMethod: flowAsset("item-method.png"),
  itemCamera: flowAsset("item-camera.png"),
  itemAlbum: flowAsset("item-album.png"),
  itemConfirm: flowAsset("item-confirm.png"),
  itemAnalyzing: flowAsset("item-analyzing.png"),
  itemSelect: flowAsset("item-select.png"),
  itemEdit: flowAsset("item-edit.png"),
  itemComplete: flowAsset("item-complete.png"),
  suggestConditions: flowAsset("suggest-conditions.png"),
  suggestAnalyzing: flowAsset("suggest-analyzing.png"),
  suggestProposal: flowAsset("suggest-proposal.png"),
  suggestResult: flowAsset("suggest-result.png"),
  suggestRecord: flowAsset("suggest-record.png"),
  wearCalendar: flowAsset("wear-calendar.png"),
  wearDetail: flowAsset("wear-detail.png"),
} as const;
