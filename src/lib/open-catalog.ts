import catalogData from './open-catalog-data.json';

export const OPEN_CATALOG_SOURCE_URL = 'https://libretv-open-catalog.internal/api.php/provide/vod';
export const OPEN_CATALOG_LOW_SOURCE_URL = 'https://libretv-open-catalog-low.internal/api.php/provide/vod';
export type OpenCatalogQuality = 'high' | 'low';

interface OpenCatalogItem {
  id: string;
  archiveId: string;
  file: string;
  lowFile?: string;
  title: string;
  aliases: string[];
  year: string;
  typeName: string;
  area: string;
  description: string;
  licenseName: string;
  licenseUrl: string;
  durationSeconds: number;
  sizeBytes: number;
  lowSizeBytes?: number;
  width: number;
  height: number;
  lowWidth?: number;
  lowHeight?: number;
  codec: string;
  lowCodec?: string;
  subtitleStatus: string;
  country: string;
}

const ITEMS = catalogData.items as OpenCatalogItem[];

function encodePath(path: string): string {
  return path.split('/').map(encodeURIComponent).join('/');
}

function videoUrl(item: OpenCatalogItem, quality: OpenCatalogQuality): string {
  const file = quality === 'low' && item.lowFile ? item.lowFile : item.file;
  return `https://archive.org/download/${encodeURIComponent(item.archiveId)}/${encodePath(file)}`;
}

function posterUrl(item: OpenCatalogItem): string {
  return `https://archive.org/services/img/${encodeURIComponent(item.archiveId)}`;
}

function toCmsVod(item: OpenCatalogItem, quality: OpenCatalogQuality) {
  const low = quality === 'low' && Boolean(item.lowFile);
  const width = low ? item.lowWidth || item.width : item.width;
  const height = low ? item.lowHeight || item.height : item.height;
  const sizeBytes = low ? item.lowSizeBytes || item.sizeBytes : item.sizeBytes;
  const codec = low ? item.lowCodec || item.codec : item.codec;
  const bitrateMbps = (sizeBytes * 8) / item.durationSeconds / 1_000_000;
  return {
    vod_id: item.id,
    vod_name: item.title,
    vod_pic: posterUrl(item),
    type_name: item.typeName,
    vod_year: item.year,
    vod_area: item.area,
    vod_remarks: `${width}×${height} · MP4 · 约 ${bitrateMbps.toFixed(2)} Mb/s 平均总码率${low ? ' · 省流版' : ''}`,
    vod_content: `${item.description}\n\n授权记录：${item.licenseName}（${item.licenseUrl}）\n来源：https://archive.org/details/${item.archiveId}\n视频：${width}×${height}，${codec}，${item.subtitleStatus}`,
    vod_play_from: 'Internet Archive MP4',
    vod_play_url: `正片$${videoUrl(item, quality)}`,
  };
}

function normalizeSearch(value: string): string {
  return value.toLocaleLowerCase().replace(/[\s\p{P}\p{S}]+/gu, '');
}

export function getOpenCatalogQuality(url: string): OpenCatalogQuality | null {
  const normalized = url.replace(/\/+$/, '');
  if (normalized === OPEN_CATALOG_SOURCE_URL) return 'high';
  if (normalized === OPEN_CATALOG_LOW_SOURCE_URL) return 'low';
  return null;
}

/** Apple CMS compatible result shape. The adapter stays in-process so the app does not call itself. */
export function searchOpenCatalog(wd: string, page = 1, quality: OpenCatalogQuality = 'high'): unknown {
  const query = normalizeSearch(wd);
  const matches = ITEMS.filter((item) => {
    const searchable = normalizeSearch(`${item.title} ${item.typeName} ${item.area} ${item.aliases.join(' ')}`);
    return searchable.includes(query);
  });
  return {
    code: 1,
    msg: '数据列表',
    page,
    pagecount: 1,
    limit: 20,
    total: matches.length,
    list: matches.map((item) => toCmsVod(item, quality)),
  };
}

export function detailOpenCatalog(id: string, quality: OpenCatalogQuality = 'high'): unknown {
  const item = ITEMS.find((entry) => entry.id === id);
  return {
    code: item ? 1 : 0,
    msg: item ? '数据列表' : '未找到数据',
    page: 1,
    pagecount: item ? 1 : 0,
    limit: 20,
    total: item ? 1 : 0,
    list: item ? [toCmsVod(item, quality)] : [],
  };
}

export function listOpenCatalogItems(): ReadonlyArray<OpenCatalogItem> {
  return ITEMS;
}
