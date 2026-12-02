import { jsonParse } from 'n8n-workflow';
import type {
	IDataObject,
	IExecuteFunctions,
	IHttpRequestMethods,
	IHttpRequestOptions,
	ILoadOptionsFunctions,
} from 'n8n-workflow';

export const BASE_URL = 'https://publishq.com/api/v1';

const PAGE_SIZE = 100;

export const SINGLE_REQUEST_UPLOAD_LIMIT = 90 * 1024 * 1024;

type Context = IExecuteFunctions | ILoadOptionsFunctions;

export async function publishQApiRequest(
	this: Context,
	method: IHttpRequestMethods,
	endpoint: string,
	options: Pick<IHttpRequestOptions, 'body' | 'qs' | 'headers' | 'json'> = {},
): Promise<IDataObject> {
	const response = (await this.helpers.httpRequestWithAuthentication.call(this, 'publishQApi', {
		method,
		url: `${BASE_URL}${endpoint}`,
		json: true,
		arrayFormat: 'repeat',
		...options,
	})) as IDataObject | string | undefined;
	if (typeof response === 'string') return response ? jsonParse<IDataObject>(response) : {};
	return response ?? {};
}

export async function publishQApiRequestPages(
	this: Context,
	endpoint: string,
	itemsKey: string,
	qs: IDataObject,
	limit?: number,
): Promise<IDataObject[]> {
	const items: IDataObject[] = [];
	for (let page = 1; ; page++) {
		const response = await publishQApiRequest.call(this, 'GET', endpoint, {
			qs: { ...qs, page, limit: PAGE_SIZE },
		});
		items.push(...((response[itemsKey] as IDataObject[] | undefined) ?? []));
		if (limit !== undefined && items.length >= limit) return items.slice(0, limit);
		const pagination = response.pagination as IDataObject | undefined;
		if (!pagination?.hasNext) return items;
	}
}

export function splitIds(value: string | string[] | undefined): string[] {
	const list = Array.isArray(value) ? value : (value ?? '').split(',');
	return list.map((id) => String(id).trim()).filter((id) => id.length > 0);
}

const LOCAL_DATE_TIME = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?)?$/;

function timeZoneOffsetMs(utcMs: number, timeZone: string): number {
	const parts = new Intl.DateTimeFormat('en-US', {
		timeZone,
		hourCycle: 'h23',
		year: 'numeric',
		month: '2-digit',
		day: '2-digit',
		hour: '2-digit',
		minute: '2-digit',
		second: '2-digit',
	}).formatToParts(new Date(utcMs));
	const part = (type: string) => Number(parts.find((p) => p.type === type)?.value);
	const wallClockMs = Date.UTC(
		part('year'),
		part('month') - 1,
		part('day'),
		part('hour'),
		part('minute'),
		part('second'),
	);
	return wallClockMs - Math.floor(utcMs / 1000) * 1000;
}

export function toUtcIsoString(value: string, timeZone: string): string | undefined {
	const trimmed = value.trim();
	const local = LOCAL_DATE_TIME.exec(trimmed);
	if (!local) {
		const parsed = new Date(trimmed);
		return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
	}
	const [, year, month, day, hour = '0', minute = '0', second = '0'] = local;
	const wallClockMs = Date.UTC(
		Number(year),
		Number(month) - 1,
		Number(day),
		Number(hour),
		Number(minute),
		Number(second),
	);
	const firstGuess = wallClockMs - timeZoneOffsetMs(wallClockMs, timeZone);
	const utcMs = wallClockMs - timeZoneOffsetMs(firstGuess, timeZone);
	return Number.isNaN(utcMs) ? undefined : new Date(utcMs).toISOString();
}

export function multipartFileBody(
	file: Buffer,
	fileName: string,
	mimeType: string,
): { body: Buffer; contentType: string } {
	const boundary = `----PublishQBoundary${Date.now().toString(16)}${Math.random().toString(16).slice(2)}`;
	const safeName = fileName.replace(/["\r\n\\]/g, '_');
	const safeMimeType = mimeType.replace(/[\r\n]/g, '');
	const head = Buffer.from(
		`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${safeName}"\r\nContent-Type: ${safeMimeType}\r\n\r\n`,
	);
	const tail = Buffer.from(`\r\n--${boundary}--\r\n`);
	return {
		body: Buffer.concat([head, file, tail]),
		contentType: `multipart/form-data; boundary=${boundary}`,
	};
}
