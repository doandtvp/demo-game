/** Bảng màu của từng vùng đất. */
import type { MapDef } from '@ctl/shared';

export type Theme = MapDef['theme'];

export interface Palette {
  sky: string[];
  hills: string[];
  sun?: string;
  top: string;
  topLight: string;
  dirt: string;
  dirtDark: string;
  dirtLight: string;
  platform: string;
  platformLight: string;
  platformDark: string;
  particle: string;
}

export type LandTheme = 'sect' | 'maple' | 'ruin' | 'crystal' | 'harbor' | 'sea' | 'isle';

const LAND_PALETTES: Record<LandTheme, Palette> = {
  sect: {
    sky: ['#4f9cd6', '#b4e0ec', '#ffecd0'],
    hills: ['#bcd6e4', '#8fb6c8', '#5f90a0'],
    sun: '#fff6dc',
    top: '#a9b09c',
    topLight: '#eef0dc',
    dirt: '#8b949a',
    dirtDark: '#5b636e',
    dirtLight: '#b2bac0',
    platform: '#a8443a',
    platformLight: '#f0b860',
    platformDark: '#5c2228',
    particle: '#ffd4e2',
  },
  maple: {
    sky: ['#4c2246', '#b04c4a', '#ffb468'],
    hills: ['#a4504e', '#7a3040', '#4e1c30'],
    sun: '#ffdca0',
    top: '#b0402f',
    topLight: '#f58a48',
    dirt: '#5c3a32',
    dirtDark: '#382224',
    dirtLight: '#815442',
    platform: '#8a5238',
    platformLight: '#d8925a',
    platformDark: '#482a24',
    particle: '#ff8648',
  },
  ruin: {
    sky: ['#120f24', '#3c1e38', '#86383e'],
    hills: ['#4a2e44', '#33202f', '#1f1421'],
    sun: '#ff5a5a',
    top: '#6c6259',
    topLight: '#b0a28c',
    dirt: '#463d40',
    dirtDark: '#29232a',
    dirtLight: '#625757',
    platform: '#6e6258',
    platformLight: '#b4a68e',
    platformDark: '#38302f',
    particle: '#ff7a5c',
  },
  crystal: {
    sky: ['#06141f', '#0c2c42', '#1c6070'],
    hills: ['#17495a', '#103645', '#0a2433'],
    top: '#3a7f8a',
    topLight: '#96ece6',
    dirt: '#25424f',
    dirtDark: '#132631',
    dirtLight: '#3a6072',
    platform: '#41707f',
    platformLight: '#a6ecee',
    platformDark: '#1b3947',
    particle: '#8af0ff',
  },
  harbor: {
    sky: ['#4a9ac6', '#a6d8de', '#ffe8c4'],
    hills: ['#86c2ce', '#4f9fb8', '#2f7a98'],
    sun: '#fff4d4',
    top: '#d6bc8a',
    topLight: '#f8e6b8',
    dirt: '#a4835c',
    dirtDark: '#6a5240',
    dirtLight: '#c6a678',
    platform: '#8e6a48',
    platformLight: '#d2a670',
    platformDark: '#553c2e',
    particle: '#ffffff',
  },
  sea: {
    sky: ['#1d3260', '#54779e', '#f2bd98'],
    hills: ['#5d8aa6', '#356888', '#1f4866'],
    sun: '#ffe2b8',
    top: '#b8a888',
    topLight: '#ecdcb0',
    dirt: '#434f7a',
    dirtDark: '#252c4c',
    dirtLight: '#6474a4',
    platform: '#74563f',
    platformLight: '#b48a62',
    platformDark: '#3e2c28',
    particle: '#c4f0ff',
  },
  isle: {
    sky: ['#141a40', '#38487e', '#a894b8'],
    hills: ['#45608e', '#2c4472', '#1a2c54'],
    sun: '#dfe8ff',
    top: '#3f7a6c',
    topLight: '#8fe0b8',
    dirt: '#474264',
    dirtDark: '#28243e',
    dirtLight: '#655f8a',
    platform: '#5c4f64',
    platformLight: '#a894a8',
    platformDark: '#322a40',
    particle: '#ffe6a0',
  },
};

/** Nơi nhìn ra biển: nền xa là mặt nước phẳng chứ không phải núi. */
export const isSeaside = (theme: Theme) => theme === 'harbor' || theme === 'sea' || theme === 'isle';
export const isLandTheme = (t: string): t is LandTheme => t in LAND_PALETTES;

export const PALETTES: Record<Theme, Palette> = {
  ...LAND_PALETTES,
  village: {
    sky: ['#8fc4d8', '#cfe6e0', '#fbe9c8'],
    hills: ['#a9ccd0', '#86b4b0', '#5f9486'],
    sun: '#fff4d0',
    top: '#6fae4e',
    topLight: '#a6d86a',
    dirt: '#8a6446',
    dirtDark: '#5f4231',
    dirtLight: '#a97e58',
    platform: '#9a6b42',
    platformLight: '#d09c62',
    platformDark: '#5f4231',
    particle: '#ffd0dc',
  },
  field: {
    sky: ['#7fc0e0', '#c8e8e4', '#fdf0c4'],
    hills: ['#a4d0d0', '#7cb8a0', '#5a9a72'],
    sun: '#fffbe0',
    top: '#7fb84a',
    topLight: '#c2e070',
    dirt: '#96693f',
    dirtDark: '#68452c',
    dirtLight: '#b98a56',
    platform: '#7f8a78',
    platformLight: '#b9c4a4',
    platformDark: '#525c50',
    particle: '#fff0a0',
  },
  bamboo: {
    sky: ['#2f5a5c', '#5f9280', '#b8d0a0'],
    hills: ['#5c8c80', '#41716a', '#2b5450'],
    sun: '#e6f4c8',
    top: '#4a8a4c',
    topLight: '#86c45c',
    dirt: '#5a5040',
    dirtDark: '#383228',
    dirtLight: '#776a52',
    platform: '#7fa648',
    platformLight: '#c0da78',
    platformDark: '#4a6a2e',
    particle: '#c8f088',
  },
  cave: {
    sky: ['#1c1836', '#352d60', '#5c4c8c'],
    hills: ['#4a4078', '#3e3566', '#322b56'],
    top: '#6e66a4',
    topLight: '#aea4e2',
    dirt: '#403a66',
    dirtDark: '#292446',
    dirtLight: '#5a5288',
    platform: '#7c74ae',
    platformLight: '#c2b8f0',
    platformDark: '#443e68',
    particle: '#8a7ac8',
  },
  storm: {
    sky: ['#1a1430', '#3a2850', '#7a4a68'],
    hills: ['#40305a', '#2f2446', '#201832'],
    top: '#5a5672',
    topLight: '#a49cc4',
    dirt: '#3a3650',
    dirtDark: '#242034',
    dirtLight: '#524c6e',
    platform: '#6a6488',
    platformLight: '#b0a8d4',
    platformDark: '#38344e',
    particle: '#c8b0ff',
  },
  clouds: {
    sky: ['#4a7fc8', '#9cc8ec', '#ffe6d0'],
    hills: ['#c4dcf0', '#d8e8f4', '#eef4f8'],
    sun: '#fffbe8',
    top: '#7cc090',
    topLight: '#c4ecb0',
    dirt: '#8890a8',
    dirtDark: '#5c6480',
    dirtLight: '#b4bccc',
    platform: '#d8c8a0',
    platformLight: '#fff4d0',
    platformDark: '#a08c64',
    particle: '#ffffff',
  },
};
