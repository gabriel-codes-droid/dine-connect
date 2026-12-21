import type { Restaurant } from '../data/restaurants';

export interface SeoText {
  title: string;
  description: string;
}

export const SITE_NAME: string;
export const HOME_SEO: SeoText;
export const RESTAURANTS_SEO: SeoText;
export function restaurantSeo(r: Restaurant): SeoText;
export function restaurantJsonLd(r: Restaurant, siteUrl: string): Record<string, unknown>;
export function siteJsonLd(siteUrl: string): Record<string, unknown>;
