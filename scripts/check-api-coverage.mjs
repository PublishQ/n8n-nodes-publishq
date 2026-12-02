import { appendFileSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';

const SPEC_URL = process.env.PUBLISHQ_OPENAPI_URL ?? 'https://publishq.com/openapi.yaml';
const METHODS = ['get', 'post', 'put', 'patch', 'delete'];

const normalize = (path) => path.replace(/\$\{[^}]+\}|\{[^}]+\}/g, '{}');

function sourceFiles(dir) {
	return readdirSync(dir).flatMap((name) => {
		const path = join(dir, name);
		if (statSync(path).isDirectory()) return sourceFiles(path);
		return path.endsWith('.ts') ? [path] : [];
	});
}

function nodeEndpoints() {
	const endpoints = new Set();
	const request = /publishQApiRequest\.call\(\s*this,\s*'([A-Z]+)',\s*[`'"]([^`'"]+)[`'"]/g;
	const pages = /publishQApiRequestPages\.call\(\s*this,\s*[`'"]([^`'"]+)[`'"]/g;
	for (const file of sourceFiles('nodes')) {
		const source = readFileSync(file, 'utf8');
		for (const [, method, path] of source.matchAll(request)) {
			endpoints.add(`${method} ${normalize(path)}`);
		}
		for (const [, path] of source.matchAll(pages)) endpoints.add(`GET ${normalize(path)}`);
	}
	return endpoints;
}

const response = await fetch(SPEC_URL);
if (!response.ok) {
	console.error(`Could not download ${SPEC_URL}: HTTP ${response.status}`);
	process.exit(2);
}
const spec = parse(await response.text());

const operations = Object.entries(spec.paths).flatMap(([path, item]) =>
	METHODS.filter((method) => item[method]).map((method) => ({
		key: `${method.toUpperCase()} ${normalize(path)}`,
		label: `${method.toUpperCase()} ${path}`,
		operationId: item[method].operationId,
		summary: item[method].summary,
	})),
);

const covered = nodeEndpoints();
const missing = operations.filter((operation) => !covered.has(operation.key));
const total = operations.length;
const headline = `${total - missing.length}/${total} API operations covered by the node`;

console.log(headline);
for (const operation of missing) {
	console.log(
		`::error title=Missing API operation::${operation.label} (${operation.operationId}): ${operation.summary}`,
	);
}

if (process.env.GITHUB_STEP_SUMMARY) {
	const rows = missing.map((o) => `| \`${o.label}\` | ${o.operationId} | ${o.summary} |`);
	const table = missing.length
		? ['', '| Endpoint | Operation | Summary |', '| --- | --- | --- |', ...rows]
		: ['', 'Every API operation is covered.'];
	appendFileSync(process.env.GITHUB_STEP_SUMMARY, [`### ${headline}`, ...table, ''].join('\n'));
}

process.exit(missing.length ? 1 : 0);
