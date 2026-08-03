import type { DistractionAppOption } from '../types';

export const COMMON_DISTRACTION_APPS: DistractionAppOption[] = [
  { label: 'Instagram',    category: 'social',    icon: 'logo-instagram',          isCommon: true },
  { label: 'TikTok',       category: 'social',    icon: 'musical-notes-outline',   isCommon: true },
  { label: 'Twitter / X',  category: 'social',    icon: 'logo-twitter',            isCommon: true },
  { label: 'YouTube',      category: 'video',     icon: 'logo-youtube',            isCommon: true },
  { label: 'Netflix',      category: 'video',     icon: 'tv-outline',              isCommon: true },
  { label: 'Snapchat',     category: 'messaging', icon: 'chatbubble-outline',      isCommon: true },
  { label: 'WhatsApp',     category: 'messaging', icon: 'logo-whatsapp',           isCommon: true },
  { label: 'Mobile games', category: 'games',     icon: 'game-controller-outline', isCommon: true },
  { label: 'Reddit',       category: 'social',    icon: 'logo-reddit',             isCommon: false },
  { label: 'Facebook',     category: 'social',    icon: 'logo-facebook',           isCommon: false },
];
