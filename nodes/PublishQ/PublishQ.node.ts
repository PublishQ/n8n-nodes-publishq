import type {
	IDataObject,
	IExecuteFunctions,
	ILoadOptionsFunctions,
	INodeExecutionData,
	INodePropertyOptions,
	INodeType,
	INodeTypeDescription,
	JsonObject,
} from 'n8n-workflow';
import { jsonParse, NodeApiError, NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

import { properties } from './properties';
import {
	multipartFileBody,
	SINGLE_REQUEST_UPLOAD_LIMIT,
	publishQApiRequest,
	publishQApiRequestPages,
	splitIds,
	toUtcIsoString,
} from './transport';

type AccountOverride = {
	accountId?: string;
	content?: string;
	mediaIds?: string;
	platformSpecificSettings?: string | IDataObject;
};

function accountOptions(response: IDataObject): INodePropertyOptions[] {
	return ((response.accounts as IDataObject[] | undefined) ?? []).map((account) => ({
		name: `${String(account.platformName || account.platformUsername)} (${String(account.platform)})`,
		value: String(account.id),
	}));
}

export class PublishQ implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'PublishQ',
		name: 'publishQ',
		icon: { light: 'file:publishq.light.svg', dark: 'file:publishq.dark.svg' },
		group: ['output'],
		version: [1],
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description: 'Schedule and publish posts to your social accounts with PublishQ',
		defaults: { name: 'PublishQ' },
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'publishQApi', required: true }],
		properties,
	};

	methods = {
		loadOptions: {
			async getAccounts(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
				const response = await publishQApiRequest.call(this, 'GET', '/accounts');
				return accountOptions(response);
			},
			async getTikTokAccounts(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
				const response = await publishQApiRequest.call(this, 'GET', '/accounts', {
					qs: { platform: 'TIKTOK' },
				});
				return accountOptions(response);
			},
			async getWorkspaces(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
				const response = await publishQApiRequest.call(this, 'GET', '/workspaces');
				return ((response.workspaces as IDataObject[] | undefined) ?? []).map((workspace) => ({
					name: String(workspace.name),
					value: String(workspace.id),
				}));
			},
		},
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];
		const timeZone = this.getTimezone();

		const dateOrThrow = (value: string, field: string, itemIndex: number) => {
			const iso = toUtcIsoString(value, timeZone);
			if (!iso) {
				throw new NodeOperationError(this.getNode(), `Invalid date for ${field}: ${value}`, {
					itemIndex,
				});
			}
			return iso;
		};
		const scheduledAtOrThrow = (value: string, itemIndex: number) =>
			dateOrThrow(value, 'Scheduled At', itemIndex);

		const parseSettings = (value: string | IDataObject | undefined, itemIndex: number) => {
			if (value === undefined || value === '') return undefined;
			const settings =
				typeof value === 'string'
					? jsonParse<IDataObject>(value, {
							errorMessage: 'Platform Settings must be valid JSON',
						})
					: value;
			if (typeof settings !== 'object' || settings === null || Array.isArray(settings)) {
				throw new NodeOperationError(this.getNode(), 'Platform Settings must be a JSON object', {
					itemIndex,
				});
			}
			return Object.keys(settings).length > 0 ? settings : undefined;
		};

		for (let i = 0; i < items.length; i++) {
			try {
				const resource = this.getNodeParameter('resource', i) as string;
				const operation = this.getNodeParameter('operation', i) as string;
				let result: IDataObject | IDataObject[];

				if (resource === 'post') {
					if (operation === 'create') {
						const accountIds = splitIds(
							this.getNodeParameter('accountIds', i) as string[] | string,
						);
						const publishMode = this.getNodeParameter('publishMode', i) as string;
						const additional = this.getNodeParameter('additionalFields', i) as IDataObject;
						const overrides =
							((additional.accountOverrides as IDataObject | undefined)?.override as
								| AccountOverride[]
								| undefined) ?? [];

						if (accountIds.length === 0) {
							throw new NodeOperationError(this.getNode(), 'Select at least one account', {
								itemIndex: i,
							});
						}
						const unknownOverride = overrides.find(
							(override) => !override.accountId || !accountIds.includes(override.accountId),
						);
						if (unknownOverride) {
							throw new NodeOperationError(
								this.getNode(),
								'Every account override must use one of the selected accounts',
								{ itemIndex: i },
							);
						}

						const body: IDataObject = {
							content: this.getNodeParameter('content', i, '') as string,
							accounts: accountIds.map((accountId) => {
								const override = overrides.find((entry) => entry.accountId === accountId);
								const account: IDataObject = { accountId };
								if (!override) return account;
								const postOverrides: IDataObject = {};
								if (override.content) postOverrides.content = override.content;
								const overrideMedia = splitIds(override.mediaIds);
								if (overrideMedia.length > 0) postOverrides.mediaIds = overrideMedia;
								if (Object.keys(postOverrides).length > 0) account.postOverrides = postOverrides;
								const settings = parseSettings(override.platformSpecificSettings, i);
								if (settings) account.platformSpecificSettings = settings;
								return account;
							}),
						};
						const mediaIds = splitIds(additional.mediaIds as string | undefined);
						if (mediaIds.length > 0) body.mediaIds = mediaIds;
						if (additional.thumbnailTimestamp)
							body.thumbnailTimestamp = additional.thumbnailTimestamp;
						if (publishMode === 'now') body.publishNow = true;
						if (publishMode === 'schedule') {
							body.scheduledAt = scheduledAtOrThrow(
								this.getNodeParameter('scheduledAt', i) as string,
								i,
							);
						}
						result = await publishQApiRequest.call(this, 'POST', '/posts', { body });
					} else if (operation === 'update') {
						const postId = this.getNodeParameter('postId', i) as string;
						const fields = this.getNodeParameter('updateFields', i) as IDataObject;
						const body: IDataObject = {};
						if (fields.content !== undefined) body.content = fields.content;
						if (fields.mediaIds !== undefined) {
							body.mediaIds = splitIds(fields.mediaIds as string);
						}
						if (fields.accountIds !== undefined) {
							body.accounts = splitIds(fields.accountIds as string[] | string).map((accountId) => ({
								accountId,
							}));
						}
						if (fields.scheduledAt) {
							body.scheduledAt = scheduledAtOrThrow(fields.scheduledAt as string, i);
						}
						if (fields.publishNow) body.publishNow = true;
						if (Object.keys(body).length === 0) {
							throw new NodeOperationError(this.getNode(), 'Add at least one field to update', {
								itemIndex: i,
							});
						}
						result = await publishQApiRequest.call(
							this,
							'PATCH',
							`/posts/${encodeURIComponent(postId)}`,
							{ body },
						);
					} else if (operation === 'get') {
						const postId = this.getNodeParameter('postId', i) as string;
						result = await publishQApiRequest.call(
							this,
							'GET',
							`/posts/${encodeURIComponent(postId)}`,
						);
					} else if (operation === 'delete') {
						const postId = this.getNodeParameter('postId', i) as string;
						await publishQApiRequest.call(this, 'DELETE', `/posts/${encodeURIComponent(postId)}`);
						result = { id: postId, deleted: true };
					} else if (operation === 'removeAccount') {
						const postId = this.getNodeParameter('postId', i) as string;
						const accountId = this.getNodeParameter('accountId', i) as string;
						await publishQApiRequest.call(
							this,
							'DELETE',
							`/posts/${encodeURIComponent(postId)}/accounts/${encodeURIComponent(accountId)}`,
						);
						result = { id: postId, removedAccountId: accountId };
					} else if (operation === 'retryAccount') {
						const postId = this.getNodeParameter('postId', i) as string;
						const accountId = this.getNodeParameter('accountId', i) as string;
						result = await publishQApiRequest.call(
							this,
							'POST',
							`/posts/${encodeURIComponent(postId)}/accounts/${encodeURIComponent(accountId)}/retry`,
						);
					} else if (operation === 'getAnalytics') {
						const postId = this.getNodeParameter('postId', i) as string;
						const options = this.getNodeParameter('analyticsOptions', i) as IDataObject;
						const accountId = options.accountId as string | undefined;
						result = accountId
							? await publishQApiRequest.call(
									this,
									'GET',
									`/posts/${encodeURIComponent(postId)}/accounts/${encodeURIComponent(accountId)}/analytics`,
								)
							: await publishQApiRequest.call(
									this,
									'GET',
									`/posts/${encodeURIComponent(postId)}/analytics`,
								);
					} else if (operation === 'getAll') {
						const returnAll = this.getNodeParameter('returnAll', i) as boolean;
						const limit = returnAll ? undefined : (this.getNodeParameter('limit', i) as number);
						const options = this.getNodeParameter('options', i) as IDataObject;
						result = await publishQApiRequestPages.call(this, '/posts', 'posts', options, limit);
					} else {
						throw new NodeOperationError(this.getNode(), `Unsupported operation: ${operation}`, {
							itemIndex: i,
						});
					}
				} else if (resource === 'account' && operation === 'getTikTokCreatorInfo') {
					const accountId = this.getNodeParameter('accountId', i) as string;
					result = await publishQApiRequest.call(
						this,
						'GET',
						`/accounts/${encodeURIComponent(accountId)}/tiktok-creator-info`,
					);
				} else if (resource === 'account' && operation === 'getAnalytics') {
					const accountId = this.getNodeParameter('accountId', i) as string;
					const options = this.getNodeParameter('options', i) as IDataObject;
					const qs: IDataObject = {};
					if (options.from) qs.from = dateOrThrow(options.from as string, 'From', i);
					if (options.to) qs.to = dateOrThrow(options.to as string, 'To', i);
					result = await publishQApiRequest.call(
						this,
						'GET',
						`/accounts/${encodeURIComponent(accountId)}/analytics`,
						{ qs },
					);
				} else if (resource === 'account') {
					const returnAll = this.getNodeParameter('returnAll', i) as boolean;
					const filters = this.getNodeParameter('filters', i) as IDataObject;
					const qs: IDataObject = {};
					if (filters.workspaceId) qs.workspaceId = filters.workspaceId;
					if ((filters.platform as string[] | undefined)?.length) qs.platform = filters.platform;
					const response = await publishQApiRequest.call(this, 'GET', '/accounts', { qs });
					const accounts = (response.accounts as IDataObject[] | undefined) ?? [];
					result = returnAll
						? accounts
						: accounts.slice(0, this.getNodeParameter('limit', i) as number);
				} else if (resource === 'media') {
					if (operation === 'upload') {
						const binaryPropertyName = this.getNodeParameter('binaryPropertyName', i) as string;
						const options = this.getNodeParameter('options', i) as IDataObject;
						const binaryData = this.helpers.assertBinaryData(i, binaryPropertyName);
						const fileName = binaryData.fileName ?? 'file';
						const mimeType = binaryData.mimeType || 'application/octet-stream';
						const folderPath = (options.folderPath as string | undefined) || undefined;
						const storedSize = binaryData.id
							? (await this.helpers.getBinaryMetadata(binaryData.id)).fileSize
							: undefined;
						const file =
							storedSize === undefined || storedSize < SINGLE_REQUEST_UPLOAD_LIMIT
								? await this.helpers.getBinaryDataBuffer(i, binaryPropertyName)
								: undefined;

						if (file && file.length < SINGLE_REQUEST_UPLOAD_LIMIT) {
							const multipart = multipartFileBody(file, fileName, mimeType);
							result = await publishQApiRequest.call(this, 'POST', '/media', {
								body: multipart.body,
								qs: folderPath ? { folderPath } : {},
								json: false,
								headers: { 'Content-Type': multipart.contentType },
							});
						} else {
							const fileSize = file ? file.length : (storedSize as number);
							const upload = await publishQApiRequest.call(this, 'POST', '/media/uploads', {
								body: { filename: fileName, contentType: mimeType, fileSize },
							});
							await this.helpers.httpRequest({
								method: 'PUT',
								url: upload.uploadUrl as string,
								body: file ?? (await this.helpers.getBinaryStream(binaryData.id as string)),
								headers: { 'Content-Type': mimeType, 'Content-Length': fileSize },
								json: false,
							});
							result = await publishQApiRequest.call(
								this,
								'POST',
								`/media/uploads/${encodeURIComponent(String(upload.id))}/complete`,
								{ body: folderPath ? { folderPath } : {} },
							);
						}
					} else if (operation === 'import') {
						const options = this.getNodeParameter('importOptions', i) as IDataObject;
						const body: IDataObject = { url: this.getNodeParameter('url', i) as string };
						for (const key of ['filename', 'folderPath', 'mimeType']) {
							if (options[key]) body[key] = options[key];
						}
						result = await publishQApiRequest.call(this, 'POST', '/media/import', { body });
					} else if (operation === 'cancelUpload') {
						const uploadId = this.getNodeParameter('uploadId', i) as string;
						await publishQApiRequest.call(
							this,
							'DELETE',
							`/media/uploads/${encodeURIComponent(uploadId)}`,
						);
						result = { id: uploadId, cancelled: true };
					} else if (operation === 'move') {
						const folderPath = this.getNodeParameter('folderPath', i, '') as string;
						result = await publishQApiRequest.call(this, 'POST', '/media/move', {
							body: {
								ids: splitIds(this.getNodeParameter('mediaIds', i) as string),
								folderPath: folderPath.trim() === '' ? null : folderPath,
							},
						});
					} else if (operation === 'get') {
						const mediaId = this.getNodeParameter('mediaId', i) as string;
						result = await publishQApiRequest.call(
							this,
							'GET',
							`/media/${encodeURIComponent(mediaId)}`,
						);
					} else if (operation === 'delete') {
						const mediaId = this.getNodeParameter('mediaId', i) as string;
						await publishQApiRequest.call(this, 'DELETE', `/media/${encodeURIComponent(mediaId)}`);
						result = { id: mediaId, deleted: true };
					} else if (operation === 'getAll') {
						const returnAll = this.getNodeParameter('returnAll', i) as boolean;
						const limit = returnAll ? undefined : (this.getNodeParameter('limit', i) as number);
						const filters = this.getNodeParameter('filters', i) as IDataObject;
						const qs: IDataObject = {};
						for (const [key, value] of Object.entries(filters)) {
							if (Array.isArray(value) ? value.length > 0 : value !== '') qs[key] = value;
						}
						result = await publishQApiRequestPages.call(this, '/media', 'media', qs, limit);
					} else {
						throw new NodeOperationError(this.getNode(), `Unsupported operation: ${operation}`, {
							itemIndex: i,
						});
					}
				} else if (resource === 'mediaFolder') {
					if (operation === 'getAll') {
						const returnAll = this.getNodeParameter('returnAll', i) as boolean;
						const response = await publishQApiRequest.call(this, 'GET', '/media/folders');
						const folders = (response.folders as IDataObject[] | undefined) ?? [];
						result = returnAll
							? folders
							: folders.slice(0, this.getNodeParameter('limit', i) as number);
					} else if (operation === 'rename') {
						result = await publishQApiRequest.call(this, 'POST', '/media/folders/rename', {
							body: {
								path: this.getNodeParameter('path', i) as string,
								name: this.getNodeParameter('name', i) as string,
							},
						});
					} else if (operation === 'deletePreview') {
						result = await publishQApiRequest.call(this, 'GET', '/media/folders/delete-preview', {
							qs: { path: this.getNodeParameter('path', i) as string },
						});
					} else if (operation === 'delete') {
						result = await publishQApiRequest.call(this, 'POST', '/media/folders/delete', {
							body: {
								path: this.getNodeParameter('path', i) as string,
								expectedFileCount: this.getNodeParameter('expectedFileCount', i) as number,
							},
						});
					} else {
						throw new NodeOperationError(this.getNode(), `Unsupported operation: ${operation}`, {
							itemIndex: i,
						});
					}
				} else if (resource === 'workspace') {
					if (operation === 'create') {
						const additional = this.getNodeParameter('additionalFields', i) as IDataObject;
						const body: IDataObject = { name: this.getNodeParameter('name', i) as string };
						if (additional.description) body.description = additional.description;
						if (additional.color) body.color = additional.color;
						result = await publishQApiRequest.call(this, 'POST', '/workspaces', { body });
					} else if (operation === 'get') {
						const workspaceId = this.getNodeParameter('workspaceId', i) as string;
						result = await publishQApiRequest.call(
							this,
							'GET',
							`/workspaces/${encodeURIComponent(workspaceId)}`,
						);
					} else if (operation === 'delete') {
						const workspaceId = this.getNodeParameter('workspaceId', i) as string;
						await publishQApiRequest.call(
							this,
							'DELETE',
							`/workspaces/${encodeURIComponent(workspaceId)}`,
						);
						result = { id: workspaceId, deleted: true };
					} else if (operation === 'addAccounts' || operation === 'removeAccounts') {
						const workspaceId = this.getNodeParameter('workspaceId', i) as string;
						const body = {
							accountIds: splitIds(this.getNodeParameter('accountIds', i) as string[] | string),
						};
						const response =
							operation === 'addAccounts'
								? await publishQApiRequest.call(
										this,
										'POST',
										`/workspaces/${encodeURIComponent(workspaceId)}/accounts`,
										{ body },
									)
								: await publishQApiRequest.call(
										this,
										'POST',
										`/workspaces/${encodeURIComponent(workspaceId)}/accounts/remove`,
										{ body },
									);
						result = (response.accounts as IDataObject[] | undefined) ?? [];
					} else if (operation === 'getAll') {
						const returnAll = this.getNodeParameter('returnAll', i) as boolean;
						const response = await publishQApiRequest.call(this, 'GET', '/workspaces');
						const workspaces = (response.workspaces as IDataObject[] | undefined) ?? [];
						result = returnAll
							? workspaces
							: workspaces.slice(0, this.getNodeParameter('limit', i) as number);
					} else {
						throw new NodeOperationError(this.getNode(), `Unsupported operation: ${operation}`, {
							itemIndex: i,
						});
					}
				} else if (resource === 'usage') {
					result = await publishQApiRequest.call(this, 'GET', '/usage');
				} else {
					throw new NodeOperationError(this.getNode(), `Unsupported resource: ${resource}`, {
						itemIndex: i,
					});
				}

				returnData.push(
					...this.helpers.constructExecutionMetaData(this.helpers.returnJsonArray(result), {
						itemData: { item: i },
					}),
				);
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({ json: { error: (error as Error).message }, pairedItem: { item: i } });
					continue;
				}
				if (error instanceof NodeOperationError) {
					throw new NodeOperationError(this.getNode(), error, { itemIndex: i });
				}
				throw new NodeApiError(this.getNode(), error as JsonObject, { itemIndex: i });
			}
		}

		return [returnData];
	}
}
