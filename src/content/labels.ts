import type { CannonKey, LiftKey, ServiceKey } from '@/lib/config';

export const LIFT_LABELS: Record<LiftKey, string> = {
  chair: '4-seat fixed-grip chairlift',
  drag: 'T-bar lift',
  surfaceConveyor: 'Covered magic carpet',
  fastChair: '6-seat high-speed chairlift',
  gondola: '8-person gondola',
  premiumGondola: '10-person premium gondola',
  highspeedEight: '8-seat high-speed chairlift',
  tricable: '3S tricable gondola',
};
export const CANNON_LABELS: Record<CannonKey, string> = {
  fan: 'Fan gun',
  lance: 'Snow lance',
  tower: 'Tower fan gun',
};
export const SERVICE_LABELS: Record<ServiceKey, { label: string; icon: string }> = {
  skiSchool: { label: 'Ski school', icon: 'S' },
  rental: { label: 'Ski rental shop', icon: 'R' },
  firstAid: { label: 'First-aid post', icon: '+' },
  restaurant: { label: 'Mountain restaurant', icon: 'D' },
  parking: { label: 'Car park', icon: 'P' },
  hotel: { label: 'Mountain hotel', icon: 'H' },
  grooming: { label: 'Piste grooming depot', icon: 'G' },
  rescue: { label: 'Mountain rescue station', icon: '!' },
  viewpoint: { label: 'Scenic viewpoint', icon: '◇' },
};
export const DIFFICULTY_LABELS = {
  blue: 'Blue · Easy',
  red: 'Red · Intermediate',
  black: 'Black · Difficult',
} as const;
export const DIFFICULTY_COLORS = { blue: '#35a7e8', red: '#e9785d', black: '#263440' } as const;
export const SERVICE_COLORS: Record<ServiceKey, string> = {
  skiSchool: '#e9785d',
  rental: '#f0c77b',
  firstAid: '#ed8c83',
  restaurant: '#b98a5e',
  parking: '#8a9aa8',
  hotel: '#c9a27a',
  grooming: '#6f8f7b',
  rescue: '#d9534f',
  viewpoint: '#8bd5ee',
};
