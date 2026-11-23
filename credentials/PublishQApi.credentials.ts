import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class PublishQApi implements ICredentialType {
	name = 'publishQApi';

	displayName = 'PublishQ API';

	icon: Icon = { light: 'file:publishq.light.svg', dark: 'file:publishq.dark.svg' };

	documentationUrl = 'https://publishq.com/docs';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			required: true,
			default: '',
			placeholder: 'pq_live_...',
			description: 'Create a key at https://publishq.com/app/api-keys',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://publishq.com/api/v1',
			url: '/accounts',
			method: 'GET',
		},
	};
}
