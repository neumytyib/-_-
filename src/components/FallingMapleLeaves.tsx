import React, { useEffect, useRef, useState } from 'react';
import { ThemeMode } from '../types';

interface FallingMapleLeavesProps {
  theme: ThemeMode;
}

type LeafSpecies = 'maple' | 'oak' | 'birch' | 'chestnut';

interface LeafSpec {
  id: number;
  leftPercent: number;
  sizePx: number; // x1 (~20px), x2 (~40px), x3 (~60px)
  baseFallDurationSec: number;
  startDelaySec: number; // індивідуальна затримка старту падіння
  swayDurationSec: number;
  swayPhaseOffset: number;
  swayDistancePx: number;
  flipX?: boolean;
  lightColor: string;
  darkColor: string;
  opacity: number;
  species: LeafSpecies;
}

const BASE_LEAF_SIZE_PX = 20;
const REF_FALL_DISTANCE_PX = 1080;

const AUTUMN_LEAVES: LeafSpec[] = [
  {
    id: 1,
    leftPercent: 4,
    sizePx: 60, // x3 Клен
    baseFallDurationSec: 68,
    startDelaySec: 11.4,
    swayDurationSec: 6.8,
    swayPhaseOffset: 0.4,
    swayDistancePx: 66,
    lightColor: '#D96F24', // Оранжевий
    darkColor: '#E8823A',
    opacity: 0.24,
    species: 'maple',
  },
  {
    id: 2,
    leftPercent: 10,
    sizePx: 22, // x1 Береза
    baseFallDurationSec: 54,
    startDelaySec: 2.6,
    swayDurationSec: 5.1,
    swayPhaseOffset: 1.9,
    swayDistancePx: 48,
    flipX: true,
    lightColor: '#D9A724', // Яскраво-жовтий березовий
    darkColor: '#ECC044',
    opacity: 0.35,
    species: 'birch',
  },
  {
    id: 3,
    leftPercent: 16,
    sizePx: 44, // x2 Дуб
    baseFallDurationSec: 62,
    startDelaySec: 17.2,
    swayDurationSec: 6.0,
    swayPhaseOffset: 3.1,
    swayDistancePx: 58,
    lightColor: '#9E5428', // Дубовий рудувато-коричневий
    darkColor: '#C27442',
    opacity: 0.29,
    species: 'oak',
  },
  {
    id: 4,
    leftPercent: 23,
    sizePx: 54, // x3 Каштан
    baseFallDurationSec: 76,
    startDelaySec: 6.1,
    swayDurationSec: 6.6,
    swayPhaseOffset: 4.5,
    swayDistancePx: 62,
    lightColor: '#864E2A', // Каштановий коричневий
    darkColor: '#AD6C42',
    opacity: 0.24,
    species: 'chestnut',
  },
  {
    id: 5,
    leftPercent: 31,
    sizePx: 62, // x3 Клен
    baseFallDurationSec: 84,
    startDelaySec: 0.2,
    swayDurationSec: 7.4,
    swayPhaseOffset: 1.1,
    swayDistancePx: 72,
    flipX: true,
    lightColor: '#B83C30', // Багряний клен
    darkColor: '#D65244',
    opacity: 0.22,
    species: 'maple',
  },
  {
    id: 6,
    leftPercent: 40,
    sizePx: 38, // x2 Береза
    baseFallDurationSec: 59,
    startDelaySec: 14.5,
    swayDurationSec: 5.8,
    swayPhaseOffset: 2.7,
    swayDistancePx: 54,
    lightColor: '#CFA024', // Золотава береза
    darkColor: '#E5BA40',
    opacity: 0.28,
    species: 'birch',
  },
  {
    id: 7,
    leftPercent: 49,
    sizePx: 23, // x1 Дуб
    baseFallDurationSec: 52,
    startDelaySec: 4.2,
    swayDurationSec: 4.9,
    swayPhaseOffset: 5.2,
    swayDistancePx: 46,
    flipX: true,
    lightColor: '#C47726', // Охристо-оранжевий дуб
    darkColor: '#DE903E',
    opacity: 0.33,
    species: 'oak',
  },
  {
    id: 8,
    leftPercent: 58,
    sizePx: 46, // x2 Каштан
    baseFallDurationSec: 72,
    startDelaySec: 19.8,
    swayDurationSec: 6.4,
    swayPhaseOffset: 0.8,
    swayDistancePx: 60,
    lightColor: '#BA5C26', // Рудо-каштановий
    darkColor: '#D9783E',
    opacity: 0.27,
    species: 'chestnut',
  },
  {
    id: 9,
    leftPercent: 67,
    sizePx: 56, // x3 Дуб
    baseFallDurationSec: 80,
    startDelaySec: 8.7,
    swayDurationSec: 7.0,
    swayPhaseOffset: 3.9,
    swayDistancePx: 66,
    flipX: true,
    lightColor: '#7D4B2B', // Темний дубовий
    darkColor: '#A36842',
    opacity: 0.23,
    species: 'oak',
  },
  {
    id: 10,
    leftPercent: 75,
    sizePx: 24, // x1 Клен
    baseFallDurationSec: 52,
    startDelaySec: 1.1,
    swayDurationSec: 5.0,
    swayPhaseOffset: 2.2,
    swayDistancePx: 50,
    lightColor: '#D96F24', // Оранжевий
    darkColor: '#E8823A',
    opacity: 0.34,
    species: 'maple',
  },
  {
    id: 11,
    leftPercent: 82,
    sizePx: 42, // x2 Береза
    baseFallDurationSec: 66,
    startDelaySec: 12.9,
    swayDurationSec: 6.2,
    swayPhaseOffset: 4.8,
    swayDistancePx: 62,
    flipX: true,
    lightColor: '#D69E24', // Жовтий
    darkColor: '#E8B842',
    opacity: 0.28,
    species: 'birch',
  },
  {
    id: 12,
    leftPercent: 89,
    sizePx: 64, // x3 Каштан
    baseFallDurationSec: 86,
    startDelaySec: 21.5,
    swayDurationSec: 7.6,
    swayPhaseOffset: 1.5,
    swayDistancePx: 68,
    lightColor: '#8B502C', // Коричневий каштан
    darkColor: '#AE6D44',
    opacity: 0.23,
    species: 'chestnut',
  },
  {
    id: 13,
    leftPercent: 94,
    sizePx: 40, // x2 Клен
    baseFallDurationSec: 60,
    startDelaySec: 5.0,
    swayDurationSec: 5.5,
    swayPhaseOffset: 3.5,
    swayDistancePx: 56,
    flipX: true,
    lightColor: '#B63B30', // Червоний
    darkColor: '#D44E42',
    opacity: 0.29,
    species: 'maple',
  },
  {
    id: 14,
    leftPercent: 6,
    sizePx: 22, // x1 Береза
    baseFallDurationSec: 57,
    startDelaySec: 16.0,
    swayDurationSec: 5.4,
    swayPhaseOffset: 0.2,
    swayDistancePx: 48,
    lightColor: '#CC9223', // Тепло-жовтий
    darkColor: '#E3AC3E',
    opacity: 0.34,
    species: 'birch',
  },
  {
    id: 15,
    leftPercent: 91,
    sizePx: 26, // x1 Каштан
    baseFallDurationSec: 64,
    startDelaySec: 9.9,
    swayDurationSec: 5.9,
    swayPhaseOffset: 2.9,
    swayDistancePx: 48,
    flipX: true,
    lightColor: '#C46824', // Теракотово-каштановий
    darkColor: '#DF803A',
    opacity: 0.32,
    species: 'chestnut',
  },
  {
    id: 16,
    leftPercent: 52,
    sizePx: 36, // x2 Дуб
    baseFallDurationSec: 65,
    startDelaySec: 7.4,
    swayDurationSec: 6.1,
    swayPhaseOffset: 4.1,
    swayDistancePx: 54,
    lightColor: '#B86A26', // Золото-рудий дуб
    darkColor: '#D6843C',
    opacity: 0.28,
    species: 'oak',
  },
];

const MapleLeafSvg: React.FC<{ mirrorClass: string }> = ({ mirrorClass }) => (
  <svg
    viewBox="0 0 80 80"
    fill="none"
    className={`w-full h-full drop-shadow-[0_2px_4px_rgba(0,0,0,0.09)] ${mirrorClass}`}
  >
    {/* Природний контур кленового листка з плавними округлими вирізами між лопатями */}
    <path
      d="M40.8 60.5 C40.9 66.2 41.3 71.5 42.6 76.2 L40.3 76.8 C39.1 71.8 38.7 66.2 38.7 60.5
         C34.8 60.7 30.8 62.6 25.0 63.4 C26.2 60.9 26.5 59.3 25.4 57.6
         C22.8 57.4 20.4 57.6 17.8 56.2 C21.2 54.4 22.6 52.8 22.3 51.0
         C27.5 51.6 31.4 52.2 33.0 50.6 C34.2 49.4 31.2 47.0 27.6 46.2
         C22.2 45.0 17.6 45.1 13.4 44.6 C15.6 42.0 15.8 40.3 14.3 38.5
         C11.4 38.1 8.2 36.6 5.4 33.8 C10.0 33.2 12.3 31.7 12.7 29.4
         C10.8 27.5 9.4 25.4 8.8 22.9 C14.0 24.9 17.8 26.1 20.3 25.1
         C21.0 23.1 20.5 20.6 21.3 18.1 C25.2 22.6 30.1 27.0 33.1 26.6
         C34.8 26.4 33.5 22.4 31.6 19.6 C30.0 17.3 28.4 16.0 27.4 15.4
         C30.6 15.0 32.6 14.1 33.3 12.1 C32.4 9.7 33.8 7.0 40.0 3.2
         C46.2 7.0 47.6 9.7 46.7 12.1 C47.4 14.1 49.4 15.0 52.6 15.4
         C51.6 16.0 50.0 17.3 48.4 19.6 C46.5 22.4 45.2 26.4 46.9 26.6
         C49.9 27.0 54.8 22.6 58.7 18.1 C59.5 20.6 59.0 23.1 59.7 25.1
         C62.2 26.1 66.0 24.9 71.2 22.9 C70.6 25.4 69.2 27.5 67.3 29.4
         C67.7 31.7 70.0 33.2 74.6 33.8 C71.8 36.6 68.6 38.1 65.7 38.5
         C64.2 40.3 64.4 42.0 66.6 44.6 C62.4 45.1 57.8 45.0 52.4 46.2
         C48.8 47.0 45.8 49.4 47.0 50.6 C48.6 52.2 52.5 51.6 57.7 51.0
         C57.4 52.8 58.8 54.4 62.2 56.2 C59.6 57.6 57.2 57.4 54.6 57.6
         C53.5 59.3 53.8 60.9 55.0 63.4 C49.2 62.6 45.2 60.7 40.8 60.5 Z"
      fill="currentColor"
    />
    {/* Пальчасті жилки листка */}
    <path
      d="M40 59 C40 42 40 24 40 8
         M40 57 C47 45 57 38 68 33
         M40 57 C33 45 23 38 12 33
         M40 58 C46 56 52 55 57 55
         M40 58 C34 56 28 55 23 55
         M40 31 C45 27 50 24 55 21
         M40 31 C35 27 30 24 25 21
         M54 41 C58 39 62 39 65 40
         M26 41 C22 39 18 39 15 40"
      stroke="#FFF8EE"
      strokeOpacity="0.24"
      strokeWidth="1.05"
      strokeLinecap="round"
    />
  </svg>
);

const OakLeafSvg: React.FC<{ mirrorClass: string }> = ({ mirrorClass }) => (
  <svg
    viewBox="0 0 80 80"
    fill="none"
    className={`w-full h-full drop-shadow-[0_2px_4px_rgba(0,0,0,0.09)] ${mirrorClass}`}
  >
    {/* Реалістичний хвилястий силует дубового листка з округлими лопатями */}
    <path
      d="M41.1 63.5 C41.2 68.4 41.6 72.8 42.3 76.6 L39.8 77.0 C39.1 73.0 38.8 68.5 38.9 63.5
         C36.6 62.6 33.0 61.2 32.2 58.0 C31.4 55.0 34.4 53.6 34.8 51.4
         C35.2 49.4 27.6 50.2 25.8 45.8 C24.2 41.8 29.8 39.2 30.8 36.6
         C31.8 34.0 21.8 34.2 20.6 28.4 C19.5 23.4 26.8 21.2 28.5 18.6
         C30.0 16.4 23.6 15.2 24.5 11.2 C25.3 7.6 31.2 7.5 33.8 8.4
         C35.2 5.4 37.3 3.4 40.0 3.4 C42.7 3.4 44.8 5.4 46.2 8.4
         C48.8 7.5 54.7 7.6 55.5 11.2 C56.4 15.2 50.0 16.4 51.5 18.6
         C53.2 21.2 60.5 23.4 59.4 28.4 C58.2 34.2 48.2 34.0 49.2 36.6
         C50.2 39.2 55.8 41.8 54.2 45.8 C52.4 50.2 44.8 49.4 45.2 51.4
         C45.6 53.6 48.6 55.0 47.8 58.0 C47.0 61.2 43.4 62.6 41.1 63.5 Z"
      fill="currentColor"
    />
    {/* Центральна і бічні жилки до кожної округлої лопаті */}
    <path
      d="M40 62 C40 44 40 25 40 7
         M40 56 C43 56 45 57 46 58
         M40 56 C37 56 35 57 34 58
         M40 48 C45 46 49 45 52 44
         M40 48 C35 46 31 45 28 44
         M40 36 C46 32 52 29 56 27
         M40 36 C34 32 28 29 24 27
         M40 21 C45 17 49 14 52 12
         M40 21 C35 17 31 14 28 12"
      stroke="#FFF8EE"
      strokeOpacity="0.24"
      strokeWidth="1.1"
      strokeLinecap="round"
    />
  </svg>
);

const BirchLeafSvg: React.FC<{ mirrorClass: string }> = ({ mirrorClass }) => (
  <svg
    viewBox="0 0 80 80"
    fill="none"
    className={`w-full h-full drop-shadow-[0_2px_4px_rgba(0,0,0,0.09)] ${mirrorClass}`}
  >
    {/* Реалістичний дельтоподібно-яйцевидний березовий листок із дрібнозубчастим краєм */}
    <path
      d="M40.9 59.5 C40.9 66.0 41.4 71.5 43.2 76.5 L41.2 77.2 C39.5 72.0 39.0 66.2 39.0 59.5
         C33.0 59.4 26.8 58.2 21.8 55.2 C22.8 53.6 22.8 52.8 21.0 52.2
         C18.8 51.4 17.5 49.4 16.5 47.6 C18.2 46.8 18.2 46.0 16.6 44.8
         C15.4 43.8 15.6 41.8 16.0 40.0 C18.0 39.6 18.2 38.8 16.8 37.5
         C16.2 36.0 17.4 33.8 18.2 32.0 C20.2 31.8 20.6 31.0 19.4 29.6
         C19.5 28.0 21.2 25.8 22.4 24.2 C24.2 24.2 24.8 23.4 23.8 22.0
         C24.5 20.4 26.6 18.4 28.0 17.0 C29.6 17.2 30.2 16.6 29.6 15.0
         C31.0 13.4 33.0 11.4 34.4 10.2 C35.8 10.6 36.2 10.0 35.8 8.4
         C37.4 6.4 38.8 4.8 40.0 3.2
         C41.2 4.8 42.6 6.4 44.2 8.4 C43.8 10.0 44.2 10.6 45.6 10.2
         C47.0 11.4 49.0 13.4 50.4 15.0 C49.8 16.6 50.4 17.2 52.0 17.0
         C53.4 18.4 55.5 20.4 56.2 22.0 C55.2 23.4 55.8 24.2 57.6 24.2
         C58.8 25.8 60.5 28.0 60.6 29.6 C59.4 31.0 59.8 31.8 61.8 32.0
         C62.6 33.8 63.8 36.0 63.2 37.5 C61.8 38.8 62.0 39.6 64.0 40.0
         C64.4 41.8 64.6 43.8 63.4 44.8 C61.8 46.0 61.8 46.8 63.5 47.6
         C62.5 49.4 61.2 51.4 59.0 52.2 C57.2 52.8 57.2 53.6 58.2 55.2
         C53.2 58.2 47.0 59.4 40.9 59.5 Z"
      fill="currentColor"
    />
    {/* Тонкі перисті жилки березового листка */}
    <path
      d="M40 58 C40 42 40 24 40 7
         M40 52 C47 48 53 46 59 45
         M40 52 C33 48 27 46 21 45
         M40 44 C47 39 54 36 60 35
         M40 44 C33 39 26 36 20 35
         M40 35 C46 30 51 27 56 26
         M40 35 C34 30 29 27 24 26
         M40 26 C44 22 48 19 52 18
         M40 26 C36 22 32 19 28 18
         M40 17 C43 14 45 12 48 11
         M40 17 C37 14 35 12 32 11"
      stroke="#FFF8EE"
      strokeOpacity="0.24"
      strokeWidth="1.0"
      strokeLinecap="round"
    />
  </svg>
);

const ChestnutLeafSvg: React.FC<{ mirrorClass: string }> = ({ mirrorClass }) => (
  <svg
    viewBox="0 0 80 80"
    fill="none"
    className={`w-full h-full drop-shadow-[0_2px_4px_rgba(0,0,0,0.09)] ${mirrorClass}`}
  >
    {/* Черешок та вузол з'єднання п'яти віялових листочків кінського каштана */}
    <path
      d="M39.0 53.5 L41.0 53.5 C41.1 61.5 41.6 69.5 42.8 76.6 L40.4 77.2 C39.3 70.0 38.9 62.0 39.0 53.5 Z"
      fill="currentColor"
    />
    {/* Центральний найбільший видовжено-оберненояйцеподібний листочок */}
    <path
      d="M40.0 54.0
         C38.4 45.0 34.2 35.5 32.8 25.5 C32.0 19.5 34.0 13.0 36.8 8.2 C38.2 5.8 39.2 4.2 40.0 3.0
         C40.8 4.2 41.8 5.8 43.2 8.2 C46.0 13.0 48.0 19.5 47.2 25.5 C45.8 35.5 41.6 45.0 40.0 54.0 Z"
      fill="currentColor"
    />
    {/* Верхній правий листочок */}
    <path
      d="M40.4 54.2
         C44.8 46.5 48.2 37.5 52.8 29.8 C56.2 24.0 61.4 19.8 66.4 17.0 C68.0 16.1 69.2 15.6 70.2 15.4
         C69.6 16.5 68.8 17.8 67.5 19.6 C63.6 25.0 58.6 30.2 54.0 36.2 C49.5 42.0 44.5 48.8 40.4 54.2 Z"
      fill="currentColor"
    />
    {/* Верхній лівий листочок */}
    <path
      d="M39.6 54.2
         C35.2 46.5 31.8 37.5 27.2 29.8 C23.8 24.0 18.6 19.8 13.6 17.0 C12.0 16.1 10.8 15.6 9.8 15.4
         C10.4 16.5 11.2 17.8 12.5 19.6 C16.4 25.0 21.4 30.2 26.0 36.2 C30.5 42.0 35.5 48.8 39.6 54.2 Z"
      fill="currentColor"
    />
    {/* Нижній правий менший листочок */}
    <path
      d="M40.6 54.6
         C47.5 50.8 54.6 46.6 62.2 44.4 C67.6 42.8 72.4 43.2 76.2 44.2 C73.2 47.0 68.8 50.4 63.4 52.6
         C56.2 55.6 48.2 55.4 40.6 54.6 Z"
      fill="currentColor"
    />
    {/* Нижній лівий менший листочок */}
    <path
      d="M39.4 54.6
         C32.5 50.8 25.4 46.6 17.8 44.4 C12.4 42.8 7.6 43.2 3.8 44.2 C6.8 47.0 11.2 50.4 16.6 52.6
         C23.8 55.6 31.8 55.4 39.4 54.6 Z"
      fill="currentColor"
    />
    {/* Прожилки кожного з 5 листочків */}
    <path
      d="M40 53 C40 37 40 21 40 6
         M40 53 C48 41 58 29 68 18
         M40 53 C32 41 22 29 12 18
         M41 54 C52 51 63 48 73 45
         M39 54 C28 51 17 48 7 45
         M40 31 L45 25 M40 31 L35 25
         M40 21 L44 16 M40 21 L36 16"
      stroke="#FFF8EE"
      strokeOpacity="0.24"
      strokeWidth="0.95"
      strokeLinecap="round"
    />
  </svg>
);

const AutumnLeafGlyph: React.FC<{ species: LeafSpecies; flipX?: boolean }> = ({
  species,
  flipX,
}) => {
  const mirrorClass = flipX ? '-scale-x-100' : '';

  if (species === 'oak') return <OakLeafSvg mirrorClass={mirrorClass} />;
  if (species === 'birch') return <BirchLeafSvg mirrorClass={mirrorClass} />;
  if (species === 'chestnut') return <ChestnutLeafSvg mirrorClass={mirrorClass} />;
  return <MapleLeafSvg mirrorClass={mirrorClass} />;
};

interface BreezeOverlayState {
  key: number;
  x: number;
  y: number;
  dir: 1 | -1;
  angleDeg: number;
}

const BreezeWispOverlay: React.FC<{
  breeze: BreezeOverlayState;
  theme: ThemeMode;
}> = ({ breeze, theme }) => {
  const gradId = `breeze-grad-${Math.round(breeze.key)}`;
  const baseRgb = theme === 'dark' ? '226, 228, 255' : '100, 105, 166';

  return (
    <div
      className="pointer-events-none fixed"
      style={
        {
          left: `${breeze.x}px`,
          top: `${breeze.y}px`,
          transform: `translate(-50%, -50%) rotate(${breeze.angleDeg}deg)`,
          '--gust-dir': String(breeze.dir),
        } as React.CSSProperties
      }
    >
      <svg
        viewBox="0 0 260 90"
        fill="none"
        className={`w-64 h-[90px] ${breeze.dir === -1 ? '-scale-x-100' : ''}`}
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={`rgba(${baseRgb}, 0)`} />
            <stop offset="28%" stopColor={`rgba(${baseRgb}, 0.45)`} />
            <stop offset="72%" stopColor={`rgba(${baseRgb}, 0.55)`} />
            <stop offset="100%" stopColor={`rgba(${baseRgb}, 0)`} />
          </linearGradient>
        </defs>
        <path
          d="M10 60C54 58 102 49 148 37C178 29 204 24 218 33C230 41 225 53 212 52C200 51 200 38 215 33C228 28 244 29 254 31"
          stroke={`url(#${gradId})`}
          strokeWidth="1.5"
          strokeLinecap="round"
          pathLength={240}
          strokeDasharray="240"
          className="maple-breeze-wisp"
        />
        <path
          d="M28 45C78 44 130 35 180 23C200 18 218 17 236 19"
          stroke={`url(#${gradId})`}
          strokeWidth="1.05"
          strokeLinecap="round"
          pathLength={240}
          strokeDasharray="240"
          style={{ animationDelay: '110ms' }}
          className="maple-breeze-wisp"
        />
        <path
          d="M6 72C52 72 104 65 152 55C178 49 198 48 216 50"
          stroke={`url(#${gradId})`}
          strokeWidth="0.95"
          strokeLinecap="round"
          pathLength={240}
          strokeDasharray="240"
          style={{ animationDelay: '210ms' }}
          className="maple-breeze-wisp"
        />
      </svg>
    </div>
  );
};

interface LeafSimState {
  spec: LeafSpec;
  anchorX: number;
  y: number;
  waitRemaining: number;
  baseVy: number;
  windOffsetX: number;
  phase: number;
  subPhase: number;
  rollPhase: number;
  omega: number;
  gustActive: boolean;
  gustElapsed: number;
  gustDuration: number;
  gustDir: 1 | -1;
  gustShiftTarget: number;
  gustEddyX: number;
  gustEddyY: number;
  gustSpinAccum: number;
  gustLastSpinAngle: number;
  lastRenderX: number;
  lastRenderY: number;
}

export const FallingMapleLeaves: React.FC<FallingMapleLeavesProps> = ({ theme }) => {
  const leafElsRef = useRef<Record<number, HTMLDivElement | null>>({});
  const themeRef = useRef<ThemeMode>(theme);
  themeRef.current = theme;

  const [breezeOverlay, setBreezeOverlay] = useState<BreezeOverlayState | null>(null);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const vwInit = window.innerWidth || 1280;

    const states: LeafSimState[] = AUTUMN_LEAVES.map((spec) => {
      // швидкість = теперішня швидкість * (0.4 * коефіцієнт розміру) * 2.5
      const sizeCoefficient = spec.sizePx / BASE_LEAF_SIZE_PX;
      const speedMultiplier = 0.4 * sizeCoefficient * 2.5;
      const baseVy = (REF_FALL_DISTANCE_PX / spec.baseFallDurationSec) * speedMultiplier;
      const startX = (spec.leftPercent / 100) * vwInit;
      const initialWait =
        spec.startDelaySec < 0.5
          ? spec.startDelaySec
          : Math.max(0.4, spec.startDelaySec + (Math.random() - 0.5) * 0.8);

      return {
        spec,
        anchorX: startX,
        y: -75,
        waitRemaining: initialWait,
        baseVy,
        windOffsetX: 0,
        phase: spec.swayPhaseOffset,
        subPhase: spec.swayPhaseOffset * 1.47,
        rollPhase: spec.swayPhaseOffset * 0.83,
        omega: (Math.PI * 2) / spec.swayDurationSec,
        gustActive: false,
        gustElapsed: 0,
        gustDuration: 3.15,
        gustDir: 1,
        gustShiftTarget: 0,
        gustEddyX: 0,
        gustEddyY: 0,
        gustSpinAccum: 0,
        gustLastSpinAngle: 0,
        lastRenderX: startX,
        lastRenderY: -75,
      };
    });

    let lastTimestamp = performance.now();
    let rafId = 0;
    let lastGustLeafId: number | null = null;
    let nextGustCountdown = 0.9 + Math.random() * 1.0;
    let overlayClearTimer: number | null = null;

    const handleResize = () => {
      const vwNow = window.innerWidth || 1280;
      states.forEach((s) => {
        s.anchorX = (s.spec.leftPercent / 100) * vwNow;
      });
    };
    window.addEventListener('resize', handleResize);

    const tick = (now: number) => {
      const dt = Math.min((now - lastTimestamp) / 1000, 0.05);
      lastTimestamp = now;

      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 800;
      const isDark = themeRef.current === 'dark';

      // Schedule random single-leaf breeze gust
      const anyGusting = states.some((s) => s.gustActive);
      if (!anyGusting) {
        nextGustCountdown -= dt;
        if (nextGustCountdown <= 0) {
          const visible = states.filter(
            (s) =>
              s.waitRemaining <= 0 &&
              s.y >= vh * 0.14 &&
              s.y <= vh * 0.72,
          );
          const pool =
            visible.length > 1
              ? visible.filter((s) => s.spec.id !== lastGustLeafId)
              : visible;

          if (pool.length > 0) {
            const picked = pool[Math.floor(Math.random() * pool.length)];
            lastGustLeafId = picked.spec.id;

            let dir: 1 | -1 = Math.random() < 0.5 ? 1 : -1;
            const currentX = picked.lastRenderX;
            if (currentX < vw * 0.18 || picked.windOffsetX <= -90) {
              dir = 1;
            } else if (currentX > vw * 0.82 || picked.windOffsetX >= 90) {
              dir = -1;
            }

            const massFactor = picked.spec.sizePx / 64; // ~0.31 to 1.0
            const intensity = 0.88 + Math.random() * 0.34;
            picked.gustActive = true;
            picked.gustElapsed = 0;
            picked.gustDuration = (3.15 + massFactor * 0.65) / (0.92 + Math.random() * 0.16);
            picked.gustDir = dir;
            picked.gustShiftTarget = Math.round((62 + massFactor * 26) * intensity);
            picked.gustEddyX = (32 + massFactor * 14) * intensity;
            picked.gustEddyY = (46 + (1 - massFactor) * 18) * intensity;
            picked.gustLastSpinAngle = 0;

            const tiltDeg = dir * (-6 + Math.random() * 9);
            setBreezeOverlay({
              key: now + Math.random(),
              x: picked.lastRenderX,
              y: picked.lastRenderY - 12,
              dir,
              angleDeg: tiltDeg,
            });

            if (overlayClearTimer !== null) {
              window.clearTimeout(overlayClearTimer);
            }
            overlayClearTimer = window.setTimeout(() => {
              setBreezeOverlay(null);
            }, 3300);

            nextGustCountdown = 1.2 + Math.random() * 2.1;
          } else {
            nextGustCountdown = 0.6;
          }
        }
      }

      for (const s of states) {
        if (s.waitRemaining > 0) {
          s.waitRemaining = Math.max(0, s.waitRemaining - dt);
          const el = leafElsRef.current[s.spec.id];
          if (el) {
            el.style.opacity = '0';
          }
          continue;
        }

        // Smooth C2 gust progress & bell envelope (zero velocity & acceleration jumps at start/end)
        let p = 0;
        let smoothBell = 0;
        let smoothBellSoft = 0;
        if (s.gustActive) {
          s.gustElapsed += dt;
          p = Math.min(1, s.gustElapsed / s.gustDuration);
          const sinP = Math.sin(Math.PI * p);
          smoothBell = sinP * sinP;
          smoothBellSoft = smoothBell * Math.sqrt(sinP);
        }

        const phaseRate = 1 - 0.25 * smoothBell;
        s.phase += s.omega * phaseRate * dt;
        s.subPhase += s.omega * 1.63 * phaseRate * dt;
        s.rollPhase += s.omega * 0.79 * phaseRate * dt;

        // Aerodynamic glide speed: stalls slightly at left/right apexes, slips faster through center
        const cosGlide = Math.cos(s.phase);
        const aeroVy =
          s.baseVy * (0.56 + 0.84 * cosGlide * cosGlide) * (1 - 0.45 * smoothBell);
        s.y += aeroVy * dt;

        // Horizontal pendulum glide smoothly softened during gust
        const swayDamp = 1 - 0.35 * smoothBell;
        const swayX =
          swayDamp *
          (s.spec.swayDistancePx * 0.52 * Math.sin(s.phase) +
            s.spec.swayDistancePx * 0.12 * Math.sin(s.subPhase));

        // Gentle aerodynamic banking & 3D flutter
        let rotZ =
          (-cosGlide * 24 + Math.sin(s.phase) * 10 + Math.sin(s.subPhase) * 6) *
          (1 - 0.3 * smoothBell);
        let rotX = Math.sin(s.phase + 0.7) * 24 + Math.cos(s.subPhase) * 11;
        let rotY = cosGlide * 22 + Math.sin(s.rollPhase) * 12;

        let eddyOffsetX = 0;
        let eddyOffsetY = 0;
        let scale = 1;

        if (s.gustActive) {
          const driftVel = (s.gustShiftTarget / s.gustDuration) * 2 * smoothBell;
          s.windOffsetX += s.gustDir * driftVel * dt;

          eddyOffsetX = s.gustDir * s.gustEddyX * smoothBell * Math.sin(2 * Math.PI * p);
          eddyOffsetY = -s.gustEddyY * smoothBellSoft;

          const spinProgress = p * p * p * (p * (p * 6 - 15) + 10);
          const targetSpin = s.gustDir * -360 * spinProgress;
          const deltaSpin = targetSpin - s.gustLastSpinAngle;
          s.gustSpinAccum += deltaSpin;
          s.gustLastSpinAngle = targetSpin;

          rotX += smoothBellSoft * 26;
          rotY += s.gustDir * smoothBellSoft * 22;
          scale = 1 + smoothBellSoft * 0.055;

          if (p >= 1) {
            s.gustActive = false;
            s.gustLastSpinAngle = 0;
            s.gustSpinAccum = s.gustSpinAccum % 360;
          }
        }

        // Wrap smoothly with randomized pause when leaf exits below bottom edge
        if (s.y > vh + 80) {
          s.y = -75;
          s.waitRemaining = 1.6 + Math.random() * 5.4;
          const jitterPercent = (Math.random() - 0.5) * 6;
          s.anchorX = ((s.spec.leftPercent + jitterPercent) / 100) * vw;
          s.windOffsetX = 0;
          s.gustActive = false;
        }

        const renderX = s.anchorX + s.windOffsetX + swayX + eddyOffsetX;
        const renderY = s.y + eddyOffsetY;
        s.lastRenderX = renderX;
        s.lastRenderY = renderY;

        const baseOpacity = isDark ? s.spec.opacity + 0.04 : s.spec.opacity;
        let fade = 1;
        if (renderY < 45) {
          fade = Math.max(0, (renderY + 75) / 120);
        } else if (renderY > vh - 110) {
          fade = Math.max(0, (vh + 60 - renderY) / 170);
        }

        const el = leafElsRef.current[s.spec.id];
        if (el) {
          el.style.transform = `translate3d(${renderX.toFixed(1)}px, ${renderY.toFixed(
            1,
          )}px, 0) perspective(360px) rotateX(${rotX.toFixed(1)}deg) rotateY(${rotY.toFixed(
            1,
          )}deg) rotateZ(${(rotZ + s.gustSpinAccum).toFixed(1)}deg) scale(${scale.toFixed(
            3,
          )})`;
          el.style.opacity = (baseOpacity * fade).toFixed(3);
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      if (overlayClearTimer !== null) {
        window.clearTimeout(overlayClearTimer);
      }
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="maple-leaves-layer pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {breezeOverlay && (
        <BreezeWispOverlay
          key={breezeOverlay.key}
          breeze={breezeOverlay}
          theme={theme}
        />
      )}

      {AUTUMN_LEAVES.map((leaf) => {
        const color = theme === 'dark' ? leaf.darkColor : leaf.lightColor;
        return (
          <div
            key={leaf.id}
            ref={(node) => {
              leafElsRef.current[leaf.id] = node;
            }}
            className="absolute top-0 left-0 will-change-transform"
            style={{
              width: `${leaf.sizePx}px`,
              height: `${leaf.sizePx}px`,
              marginLeft: `${-leaf.sizePx / 2}px`,
              marginTop: `${-leaf.sizePx / 2}px`,
              color,
              opacity: 0,
            }}
          >
            <AutumnLeafGlyph species={leaf.species} flipX={leaf.flipX} />
          </div>
        );
      })}
    </div>
  );
};
