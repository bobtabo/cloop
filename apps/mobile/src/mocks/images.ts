/**
 * This is a program developed by BobTabo.
 *
 * Copyright (c) 2026 BobTabo. All Rights Reserved.
 */

/**
 * モック用の画像（Figma Make のサンプル画像）。
 * バックエンド連携後は、API が返す画像 URL（{ uri }）に置き換える。
 */
export const mockImages = {
  avatar: require('../../assets/images/avatar.webp'),
  bag: require('../../assets/images/bag.webp'),
  cardigan: require('../../assets/images/cardigan.webp'),
  coat: require('../../assets/images/coat.webp'),
  denim: require('../../assets/images/denim.webp'),
  hero: require('../../assets/images/hero.webp'),
  knit: require('../../assets/images/knit.webp'),
  knitDetail: require('../../assets/images/knit-detail.webp'),
  loginClothes: require('../../assets/images/login-clothes.webp'),
  logo: require('../../assets/images/logo.webp'),
  mark: require('../../assets/images/mark.webp'),
  outfit: require('../../assets/images/outfit.webp'),
  pants: require('../../assets/images/pants.webp'),
  shirt: require('../../assets/images/shirt.webp'),
  shoes: require('../../assets/images/shoes.webp'),
  skirt: require('../../assets/images/skirt.webp'),
} as const;
