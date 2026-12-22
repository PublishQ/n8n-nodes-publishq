import type { INodeProperties } from 'n8n-workflow';

const show = (resource: string, operation: string[]) => ({
	show: { resource: [resource], operation },
});

const PLATFORMS = [
	{ name: 'Bluesky', value: 'BLUESKY' },
	{ name: 'Facebook', value: 'FACEBOOK' },
	{ name: 'Instagram', value: 'INSTAGRAM' },
	{ name: 'LinkedIn', value: 'LINKEDIN' },
	{ name: 'Threads', value: 'THREADS' },
	{ name: 'TikTok', value: 'TIKTOK' },
	{ name: 'X (Twitter)', value: 'TWITTER' },
	{ name: 'YouTube', value: 'YOUTUBE' },
];

function returnAllAndLimit(resource: string): INodeProperties[] {
	return [
		{
			displayName: 'Return All',
			name: 'returnAll',
			type: 'boolean',
			displayOptions: show(resource, ['getAll']),
			default: false,
			description: 'Whether to return all results or only up to a given limit',
		},
		{
			displayName: 'Limit',
			name: 'limit',
			type: 'number',
			displayOptions: { show: { resource: [resource], operation: ['getAll'], returnAll: [false] } },
			typeOptions: { minValue: 1 },
			default: 50,
			description: 'Max number of results to return',
		},
	];
}

const resource: INodeProperties = {
	displayName: 'Resource',
	name: 'resource',
	type: 'options',
	noDataExpression: true,
	options: [
		{ name: 'Account', value: 'account' },
		{ name: 'Media', value: 'media' },
		{ name: 'Media Folder', value: 'mediaFolder' },
		{ name: 'Post', value: 'post' },
		{ name: 'Usage', value: 'usage' },
		{ name: 'Workspace', value: 'workspace' },
	],
	default: 'post',
};

const postOperations: INodeProperties = {
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['post'] } },
	options: [
		{
			name: 'Create',
			value: 'create',
			description: 'Create a post for one or more accounts',
			action: 'Create a post',
		},
		{ name: 'Delete', value: 'delete', description: 'Delete a post', action: 'Delete a post' },
		{ name: 'Get', value: 'get', description: 'Get a post', action: 'Get a post' },
		{
			name: 'Get Analytics',
			value: 'getAnalytics',
			description: 'Get the views, likes, comments and shares of a post',
			action: 'Get post analytics',
		},
		{ name: 'Get Many', value: 'getAll', description: 'Get many posts', action: 'Get many posts' },
		{
			name: 'Remove Account',
			value: 'removeAccount',
			description: 'Stop a post from being published to one of its accounts',
			action: 'Remove an account from a post',
		},
		{
			name: 'Retry Account',
			value: 'retryAccount',
			description: 'Publish a failed post again on one account',
			action: 'Retry a failed account',
		},
		{
			name: 'Update',
			value: 'update',
			description: 'Update a draft or scheduled post',
			action: 'Update a post',
		},
	],
	default: 'create',
};

const postFields: INodeProperties[] = [
	{
		displayName: 'Account Names or IDs',
		name: 'accountIds',
		type: 'multiOptions',
		typeOptions: { loadOptionsMethod: 'getAccounts' },
		required: true,
		displayOptions: show('post', ['create']),
		default: [],
		description:
			'Accounts to post to. Choose from the list, or specify IDs using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
	},
	{
		displayName: 'Content',
		name: 'content',
		type: 'string',
		typeOptions: { rows: 4 },
		displayOptions: show('post', ['create']),
		default: '',
		description:
			'Text of the post, shared by every account unless an account override sets its own',
	},
	{
		displayName: 'Publish',
		name: 'publishMode',
		type: 'options',
		displayOptions: show('post', ['create']),
		options: [
			{ name: 'Now', value: 'now', description: 'Publish right away' },
			{
				name: 'At a Scheduled Time',
				value: 'schedule',
				description: 'Publish at a set date and time',
			},
			{ name: 'Save as Draft', value: 'draft', description: 'Save the post without publishing it' },
		],
		default: 'now',
	},
	{
		displayName: 'Scheduled At',
		name: 'scheduledAt',
		type: 'dateTime',
		required: true,
		displayOptions: {
			show: { resource: ['post'], operation: ['create'], publishMode: ['schedule'] },
		},
		default: '',
		description: "When to publish. A time without a time zone is read in the workflow's time zone.",
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		displayOptions: show('post', ['create']),
		default: {},
		options: [
			{
				displayName: 'Account Overrides',
				name: 'accountOverrides',
				type: 'fixedCollection',
				typeOptions: { multipleValues: true },
				placeholder: 'Add Account Override',
				default: {},
				description: 'Content, media or platform settings for one account',
				options: [
					{
						displayName: 'Override',
						name: 'override',
						values: [
							{
								displayName: 'Account Name or ID',
								name: 'accountId',
								type: 'options',
								typeOptions: { loadOptionsMethod: 'getAccounts' },
								default: '',
								description:
									'One of the accounts selected above. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
							},
							{
								displayName: 'Content',
								name: 'content',
								type: 'string',
								typeOptions: { rows: 4 },
								default: '',
								description: 'Text for this account. Leave empty to use the shared content.',
							},
							{
								displayName: 'Media IDs',
								name: 'mediaIds',
								type: 'string',
								default: '',
								description:
									'Comma-separated media IDs for this account. Leave empty to use the shared media.',
							},
							{
								displayName: 'Platform Settings (JSON)',
								name: 'platformSpecificSettings',
								type: 'json',
								default: '{}',
								description:
									'Settings for the account\'s platform, for example {"privacyStatus": "unlisted"} for YouTube. See the PublishQ API reference for every platform.',
							},
						],
					},
				],
			},
			{
				displayName: 'Media IDs',
				name: 'mediaIds',
				type: 'string',
				default: '',
				description: 'Comma-separated IDs of media to attach, from the Media > Upload operation',
			},
			{
				displayName: 'Video Thumbnail Timestamp (Ms)',
				name: 'thumbnailTimestamp',
				type: 'number',
				typeOptions: { minValue: 0 },
				default: 0,
				description: 'Frame to use as the video cover on Instagram and TikTok, in milliseconds',
			},
		],
	},
	{
		displayName: 'Post ID',
		name: 'postId',
		type: 'string',
		required: true,
		displayOptions: show('post', [
			'delete',
			'get',
			'getAnalytics',
			'removeAccount',
			'retryAccount',
			'update',
		]),
		default: '',
	},
	{
		displayName: 'Account Name or ID',
		name: 'accountId',
		type: 'options',
		typeOptions: { loadOptionsMethod: 'getAccounts' },
		required: true,
		displayOptions: show('post', ['removeAccount', 'retryAccount']),
		default: '',
		description:
			'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
	},
	{
		displayName: 'Options',
		name: 'analyticsOptions',
		type: 'collection',
		placeholder: 'Add Option',
		displayOptions: show('post', ['getAnalytics']),
		default: {},
		options: [
			{
				displayName: 'Account Name or ID',
				name: 'accountId',
				type: 'options',
				typeOptions: { loadOptionsMethod: 'getAccounts' },
				default: '',
				description:
					'Only this account\'s numbers. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
			},
		],
	},
	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		displayOptions: show('post', ['update']),
		default: {},
		options: [
			{
				displayName: 'Account Names or IDs',
				name: 'accountIds',
				type: 'multiOptions',
				typeOptions: { loadOptionsMethod: 'getAccounts' },
				default: [],
				description:
					'Accounts to post to. Choose from the list, or specify IDs using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
			},
			{
				displayName: 'Content',
				name: 'content',
				type: 'string',
				typeOptions: { rows: 4 },
				default: '',
			},
			{
				displayName: 'Media IDs',
				name: 'mediaIds',
				type: 'string',
				default: '',
				description: 'Comma-separated IDs of media to attach',
			},
			{
				displayName: 'Publish Now',
				name: 'publishNow',
				type: 'boolean',
				default: false,
				description: 'Whether to publish the post right away',
			},
			{
				displayName: 'Scheduled At',
				name: 'scheduledAt',
				type: 'dateTime',
				default: '',
				description:
					"When to publish. A time without a time zone is read in the workflow's time zone.",
			},
		],
	},
	...returnAllAndLimit('post'),
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		displayOptions: show('post', ['getAll']),
		default: {},
		options: [
			{
				displayName: 'Include Imported',
				name: 'includeImported',
				type: 'boolean',
				default: false,
				description: 'Whether to include posts imported from the connected platforms',
			},
			{
				displayName: 'Only Imported',
				name: 'onlyImported',
				type: 'boolean',
				default: false,
				description: 'Whether to return only posts imported from the connected platforms',
			},
		],
	},
];

const accountOperations: INodeProperties = {
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['account'] } },
	options: [
		{
			name: 'Get Many',
			value: 'getAll',
			description: 'Get many connected accounts',
			action: 'Get many accounts',
		},
		{
			name: 'Get Analytics',
			value: 'getAnalytics',
			description: 'Get the followers and other numbers of an account over time',
			action: 'Get account analytics',
		},
		{
			name: 'Get TikTok Creator Info',
			value: 'getTikTokCreatorInfo',
			description: 'Get the privacy levels and interaction settings a TikTok account can post with',
			action: 'Get creator info',
		},
	],
	default: 'getAll',
};

const accountFields: INodeProperties[] = [
	{
		displayName: 'TikTok Account Name or ID',
		name: 'accountId',
		type: 'options',
		typeOptions: { loadOptionsMethod: 'getTikTokAccounts' },
		required: true,
		displayOptions: show('account', ['getTikTokCreatorInfo']),
		default: '',
		description:
			'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
	},
	{
		displayName: 'Account Name or ID',
		name: 'accountId',
		type: 'options',
		typeOptions: { loadOptionsMethod: 'getAccounts' },
		required: true,
		displayOptions: show('account', ['getAnalytics']),
		default: '',
		description:
			'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
	},
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		displayOptions: show('account', ['getAnalytics']),
		default: {},
		options: [
			{
				displayName: 'From',
				name: 'from',
				type: 'dateTime',
				default: '',
				description: 'Start of the history window. Defaults to 30 days before To.',
			},
			{
				displayName: 'To',
				name: 'to',
				type: 'dateTime',
				default: '',
				description: 'End of the history window. Defaults to now.',
			},
		],
	},
	...returnAllAndLimit('account'),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		displayOptions: show('account', ['getAll']),
		default: {},
		options: [
			{
				displayName: 'Platforms',
				name: 'platform',
				type: 'multiOptions',
				options: PLATFORMS,
				default: [],
			},
			{
				displayName: 'Workspace Name or ID',
				name: 'workspaceId',
				type: 'options',
				typeOptions: { loadOptionsMethod: 'getWorkspaces' },
				default: '',
				description:
					'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
			},
		],
	},
];

const mediaOperations: INodeProperties = {
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['media'] } },
	options: [
		{
			name: 'Cancel Upload',
			value: 'cancelUpload',
			description: 'Cancel an unfinished upload and free its storage',
			action: 'Cancel a media upload',
		},
		{ name: 'Delete', value: 'delete', description: 'Delete a media file', action: 'Delete media' },
		{ name: 'Get', value: 'get', description: 'Get a media file', action: 'Get media' },
		{
			name: 'Get Many',
			value: 'getAll',
			description: 'Get many media files',
			action: 'Get many media',
		},
		{
			name: 'Import From URL',
			value: 'import',
			description: 'Add an image or video from a link to the media library',
			action: 'Import media from a URL',
		},
		{
			name: 'Move',
			value: 'move',
			description: 'Move media files to a folder',
			action: 'Move media',
		},
		{
			name: 'Upload',
			value: 'upload',
			description: 'Upload a file to attach to posts',
			action: 'Upload media',
		},
	],
	default: 'upload',
};

const mediaFields: INodeProperties[] = [
	{
		displayName: 'Input Binary Field',
		name: 'binaryPropertyName',
		type: 'string',
		required: true,
		displayOptions: show('media', ['upload']),
		default: 'data',
		hint: 'The name of the input binary field containing the file to upload',
	},
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		displayOptions: show('media', ['upload']),
		default: {},
		options: [
			{
				displayName: 'Folder Path',
				name: 'folderPath',
				type: 'string',
				default: '',
				placeholder: 'campaigns/launch',
				description: 'Folder in the media library to put the file in',
			},
		],
	},
	{
		displayName: 'URL',
		name: 'url',
		type: 'string',
		required: true,
		displayOptions: show('media', ['import']),
		default: '',
		placeholder: 'https://example.com/photo.jpg',
		description: 'An http or https link to the image or video',
	},
	{
		displayName: 'Options',
		name: 'importOptions',
		type: 'collection',
		placeholder: 'Add Option',
		displayOptions: show('media', ['import']),
		default: {},
		options: [
			{
				displayName: 'File Name',
				name: 'filename',
				type: 'string',
				default: '',
				description: 'Name in the media library. Defaults to the last part of the link.',
			},
			{
				displayName: 'Folder Path',
				name: 'folderPath',
				type: 'string',
				default: '',
				placeholder: 'campaigns/launch',
				description: 'Folder in the media library to put the file in',
			},
			{
				displayName: 'MIME Type',
				name: 'mimeType',
				type: 'string',
				default: '',
				placeholder: 'image/jpeg',
				description: 'Content type to use when the link does not send a specific one',
			},
		],
	},
	{
		displayName: 'Upload ID',
		name: 'uploadId',
		type: 'string',
		required: true,
		displayOptions: show('media', ['cancelUpload']),
		default: '',
	},
	{
		displayName: 'Media IDs',
		name: 'mediaIds',
		type: 'string',
		required: true,
		displayOptions: show('media', ['move']),
		default: '',
		description: 'Comma-separated IDs of the media files to move, up to 100',
	},
	{
		displayName: 'Folder Path',
		name: 'folderPath',
		type: 'string',
		displayOptions: show('media', ['move']),
		default: '',
		placeholder: 'campaigns/launch',
		description:
			'Folder to move the files to. A folder that does not exist yet is created. Leave empty to move them to the top level.',
	},
	{
		displayName: 'Media ID',
		name: 'mediaId',
		type: 'string',
		required: true,
		displayOptions: show('media', ['delete', 'get']),
		default: '',
	},
	...returnAllAndLimit('media'),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		displayOptions: show('media', ['getAll']),
		default: {},
		options: [
			{
				displayName: 'Folder Path',
				name: 'folderPath',
				type: 'string',
				default: '',
			},
			{
				displayName: 'Include Subfolders',
				name: 'includeSubfolders',
				type: 'boolean',
				default: false,
				description: 'Whether to include files from subfolders of the folder path',
			},
			{
				displayName: 'Media Types',
				name: 'mediaTypes',
				type: 'multiOptions',
				options: [
					{ name: 'Image', value: 'IMAGE' },
					{ name: 'Video', value: 'VIDEO' },
				],
				default: [],
			},
			{
				displayName: 'Sources',
				name: 'sources',
				type: 'multiOptions',
				options: [
					{ name: 'AI Generated', value: 'AI_GENERATED' },
					{ name: 'Generated', value: 'GENERATED' },
					{ name: 'Upload', value: 'UPLOAD' },
				],
				default: [],
			},
		],
	},
];

const mediaFolderOperations: INodeProperties = {
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['mediaFolder'] } },
	options: [
		{
			name: 'Delete',
			value: 'delete',
			description: 'Delete a folder with every file in it and in its subfolders',
			action: 'Delete a media folder',
		},
		{
			name: 'Get Delete Preview',
			value: 'deletePreview',
			description: 'Count what deleting a folder would remove',
			action: 'Get a media folder delete preview',
		},
		{
			name: 'Get Many',
			value: 'getAll',
			description: 'Get every folder in the media library',
			action: 'Get many media folders',
		},
		{
			name: 'Rename',
			value: 'rename',
			description: 'Rename a folder',
			action: 'Rename a media folder',
		},
	],
	default: 'getAll',
};

const mediaFolderFields: INodeProperties[] = [
	{
		displayName: 'Folder Path',
		name: 'path',
		type: 'string',
		required: true,
		displayOptions: show('mediaFolder', ['delete', 'deletePreview', 'rename']),
		default: '',
		placeholder: 'campaigns/launch',
	},
	{
		displayName: 'New Name',
		name: 'name',
		type: 'string',
		required: true,
		displayOptions: show('mediaFolder', ['rename']),
		default: '',
		description:
			'New name for the last part of the path: campaigns/launch renamed to spring becomes campaigns/spring',
	},
	{
		displayName: 'Expected File Count',
		name: 'expectedFileCount',
		type: 'number',
		required: true,
		displayOptions: show('mediaFolder', ['delete']),
		typeOptions: { minValue: 0 },
		default: 0,
		description:
			'The fileCount from Get Delete Preview. If the folder now holds a different number of files, nothing is deleted.',
	},
	...returnAllAndLimit('mediaFolder'),
];

const workspaceOperations: INodeProperties = {
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['workspace'] } },
	options: [
		{
			name: 'Add Accounts',
			value: 'addAccounts',
			description: 'Move accounts into a workspace, out of the one they are in now',
			action: 'Add accounts to a workspace',
		},
		{
			name: 'Create',
			value: 'create',
			description: 'Create a workspace',
			action: 'Create a workspace',
		},
		{
			name: 'Delete',
			value: 'delete',
			description: 'Delete a workspace. Its accounts stay connected.',
			action: 'Delete a workspace',
		},
		{ name: 'Get', value: 'get', description: 'Get a workspace', action: 'Get a workspace' },
		{
			name: 'Get Many',
			value: 'getAll',
			description: 'Get many workspaces',
			action: 'Get many workspaces',
		},
		{
			name: 'Remove Accounts',
			value: 'removeAccounts',
			description: 'Take accounts out of a workspace. They stay connected.',
			action: 'Remove accounts from a workspace',
		},
	],
	default: 'getAll',
};

const workspaceFields: INodeProperties[] = [
	{
		displayName: 'Name',
		name: 'name',
		type: 'string',
		required: true,
		displayOptions: show('workspace', ['create']),
		default: '',
		typeOptions: { maxLength: 50 },
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		displayOptions: show('workspace', ['create']),
		default: {},
		options: [
			{
				displayName: 'Color',
				name: 'color',
				type: 'color',
				default: '#6366f1',
				description: 'Accent color of the workspace',
			},
			{
				displayName: 'Description',
				name: 'description',
				type: 'string',
				default: '',
				typeOptions: { maxLength: 500 },
			},
		],
	},
	{
		displayName: 'Workspace Name or ID',
		name: 'workspaceId',
		type: 'options',
		typeOptions: { loadOptionsMethod: 'getWorkspaces' },
		required: true,
		displayOptions: show('workspace', ['addAccounts', 'delete', 'get', 'removeAccounts']),
		default: '',
		description:
			'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
	},
	{
		displayName: 'Account Names or IDs',
		name: 'accountIds',
		type: 'multiOptions',
		typeOptions: { loadOptionsMethod: 'getAccounts' },
		required: true,
		displayOptions: show('workspace', ['addAccounts', 'removeAccounts']),
		default: [],
		description:
			'Up to 100 accounts. Choose from the list, or specify IDs using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
	},
	...returnAllAndLimit('workspace'),
];

const usageOperations: INodeProperties = {
	displayName: 'Operation',
	name: 'operation',
	type: 'options',
	noDataExpression: true,
	displayOptions: { show: { resource: ['usage'] } },
	options: [
		{
			name: 'Get',
			value: 'get',
			description: 'Get the plan, its limits and how much of each is used',
			action: 'Get plan usage',
		},
	],
	default: 'get',
};

export const properties: INodeProperties[] = [
	resource,
	postOperations,
	...postFields,
	accountOperations,
	...accountFields,
	mediaOperations,
	...mediaFields,
	mediaFolderOperations,
	...mediaFolderFields,
	workspaceOperations,
	...workspaceFields,
	usageOperations,
];
