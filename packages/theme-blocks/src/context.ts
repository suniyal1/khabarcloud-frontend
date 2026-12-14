import type { Article, Author, Category, Edition, Poll, Tenant, Theme, WidgetConfig } from "@khabarcloud/mock-data";
import type { Locale } from "@khabarcloud/i18n";

/** Everything a block may read. Built on the server by the site app and in the browser by the studio builder. */
export interface SiteCtx {
  tenant: Tenant;
  theme: Theme;
  locale: Locale;
  categories: Category[];
  latest: Article[];
  popular: Article[];
  breaking: Article[];
  videos: Article[];
  galleries: Article[];
  byCategory: Record<string, Article[]>;
  authors: Record<string, Author>;
  polls: Poll[];
  editions: Edition[];
  widgets: WidgetConfig[];
  /** "/_preview" style prefix in the studio; "" on the live site. */
  href: (path: string) => string;
  img: (seed: string, w?: number) => string;
  articleHref: (a: Article) => string;
  /** Builder preview: links are inert and plugin frames show placeholders. */
  preview?: boolean;
}

export interface PuckLikeData {
  root: { props: Record<string, unknown> };
  content: { type: string; props: Record<string, unknown> & { id: string } }[];
}
