<p align="center">
  <a href="https://publishq.com"><img src=".github/assets/publishq.svg" height="72" alt="PublishQ" /></a>
  &nbsp;&nbsp;&nbsp;&nbsp;
  <a href="https://n8n.io"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/n8n-dark.png" /><img src=".github/assets/n8n.png" height="72" alt="n8n" /></picture></a>
</p>

<h1 align="center">PublishQ n8n node</h1>

<h3 align="center">Publish and schedule social media posts from your n8n workflows.</h3>

<p align="center">
  <a href="https://publishq.com"><b>Website</b></a> ·
  <a href="https://publishq.com/docs"><b>Docs</b></a> ·
  <a href="https://publishq.com/docs-scalar"><b>API reference</b></a> ·
  <a href="https://publishq.com/pricing"><b>Pricing</b></a> ·
  <a href="https://publishq.com/support"><b>Support</b></a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/n8n-nodes-publishq"><img src="https://img.shields.io/npm/v/n8n-nodes-publishq?label=n8n-nodes-publishq&color=FF6433" alt="n8n-nodes-publishq on npm" /></a>
  <a href="https://docs.n8n.io/integrations/community-nodes/installation/"><img src="https://img.shields.io/badge/n8n-community%20node-FF6433" alt="n8n community node" /></a>
  <a href="https://publishq.com/openapi.yaml"><img src="https://img.shields.io/badge/OpenAPI-3-FF6433" alt="OpenAPI spec" /></a>
</p>

<p align="center">
  <a href="https://publishq.com">
    <img src="https://raw.githubusercontent.com/PublishQ/PublishQ/master/.github/assets/banner.jpg" alt="PublishQ: schedule to every social platform from one dashboard" width="100%" />
  </a>
</p>

<p align="center">
  <a href="https://publishq.com/youtube-scheduler"><img src="https://raw.githubusercontent.com/PublishQ/PublishQ/master/.github/assets/platforms/youtube.svg" width="36" alt="YouTube scheduler" title="YouTube" /></a>&nbsp;&nbsp;
  <a href="https://publishq.com/tiktok-scheduler"><img src="https://raw.githubusercontent.com/PublishQ/PublishQ/master/.github/assets/platforms/tiktok.svg" width="36" alt="TikTok scheduler" title="TikTok" /></a>&nbsp;&nbsp;
  <a href="https://publishq.com/twitter-scheduler"><img src="https://raw.githubusercontent.com/PublishQ/PublishQ/master/.github/assets/platforms/twitter.svg" width="36" alt="X / Twitter scheduler" title="X / Twitter" /></a>&nbsp;&nbsp;
  <a href="https://publishq.com/instagram-scheduler"><img src="https://raw.githubusercontent.com/PublishQ/PublishQ/master/.github/assets/platforms/instagram.svg" width="36" alt="Instagram scheduler" title="Instagram" /></a>&nbsp;&nbsp;
  <a href="https://publishq.com/facebook-scheduler"><img src="https://raw.githubusercontent.com/PublishQ/PublishQ/master/.github/assets/platforms/facebook.svg" width="36" alt="Facebook scheduler" title="Facebook" /></a>&nbsp;&nbsp;
  <a href="https://publishq.com/threads-scheduler"><img src="https://raw.githubusercontent.com/PublishQ/PublishQ/master/.github/assets/platforms/threads.svg" width="36" alt="Threads scheduler" title="Threads" /></a>&nbsp;&nbsp;
  <a href="https://publishq.com/linkedin-scheduler"><img src="https://raw.githubusercontent.com/PublishQ/PublishQ/master/.github/assets/platforms/linkedin.svg" width="36" alt="LinkedIn scheduler" title="LinkedIn" /></a>&nbsp;&nbsp;
  <a href="https://publishq.com/bluesky-scheduler"><img src="https://raw.githubusercontent.com/PublishQ/PublishQ/master/.github/assets/platforms/bluesky.svg" width="36" alt="Bluesky scheduler" title="Bluesky" /></a>
</p>

<br />

## What is this

[PublishQ](https://publishq.com) is a social media platform for creators. You write a post once and publish it now, or schedule it for later, on every account you've connected.

This package adds a **PublishQ** node to [n8n](https://n8n.io), so any workflow can do the same: turn an RSS item into a LinkedIn post, send a rendered video to YouTube Shorts and TikTok, or let an AI Agent schedule a week of posts. The node also works as a tool for n8n's AI Agent.

## Install

In n8n, open **Settings → Community Nodes → Install**, enter `n8n-nodes-publishq` and confirm. The [n8n guide](https://docs.n8n.io/integrations/community-nodes/installation/) covers the details, including installs on the command line.

## Connect your account

1. Sign in to PublishQ, or [create an account](https://publishq.com/register).
2. Open [API Keys](https://publishq.com/app/api-keys) and create a key with the scopes your workflow needs.
3. In n8n, add a **PublishQ API** credential and paste the key. n8n checks it by listing your accounts.

| Scope                                  | Needed for                                                                       |
| -------------------------------------- | -------------------------------------------------------------------------------- |
| `accounts:read`                        | Picking accounts, account analytics, TikTok creator info, testing the credential |
| `posts:read` · `posts:write`           | Reading and creating posts                                                       |
| `media:read` · `media:write`           | Uploads, media files and folders                                                 |
| `workspaces:read` · `workspaces:write` | Workspaces                                                                       |

## What the node can do

| Resource            | Operations                                                                                                                            |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| **✍ Post**         | Create (publish now, schedule or save as a draft) · Get · Get Many · Get Analytics · Update · Retry Account · Remove Account · Delete |
| **🎬 Media**        | Upload · Import From URL · Get · Get Many · Move · Cancel Upload · Delete                                                             |
| **📁 Media Folder** | Get Many · Rename · Get Delete Preview · Delete                                                                                       |
| **👤 Account**      | Get Many · Get Analytics · Get TikTok Creator Info                                                                                    |
| **🗂 Workspace**    | Create · Get · Get Many · Add Accounts · Remove Accounts · Delete                                                                     |
| **📊 Usage**        | Get                                                                                                                                   |

Accounts and workspaces appear as dropdowns, so you pick them by name instead of copying IDs.

## Examples

### Post with an image or video

1. Get the file into the workflow, for example with an **HTTP Request** node set to return a file.
2. **PublishQ → Media → Upload** sends it to your media library. Big videos work too: the node picks the right upload method for the file size.
3. **PublishQ → Post → Create**, with the upload's `id` under **Additional Fields → Media IDs**.

### Schedule for later

Set **Publish** to **At a Scheduled Time** and fill in **Scheduled At**. A time without a time zone uses the workflow's time zone, and expressions such as `{{ $now.plus(1, 'day').set({ hour: 9 }).toISO() }}` work too.

### Different text for each platform

Under **Additional Fields → Account Overrides**, pick one of the selected accounts and give it its own text, media or platform settings. Platform settings are JSON, for example `{"privacyStatus": "unlisted"}` for YouTube or `{"contentType": "story"}` for Instagram. The [API reference](https://publishq.com/docs-scalar) lists the settings for every platform.

### Post to TikTok

TikTok asks for its settings on every post.

1. **Account → Get TikTok Creator Info** returns the privacy levels the account allows in `privacyLevelOptions`.
2. Add an account override for the TikTok account with settings such as:

```json
{
	"privacyLevel": "PUBLIC_TO_EVERYONE",
	"disableComment": false,
	"disableDuet": false,
	"disableStitch": false,
	"brandContentToggle": false,
	"brandOrganicToggle": false
}
```

### Clean up a folder

Run **Media Folder → Get Delete Preview** and pass its `fileCount` to **Delete** as **Expected File Count**. If files were added or removed in between, nothing is deleted. Files that a draft or scheduled post still uses are always kept.

## FAQ

<details>
<summary><b>Do I need a paid n8n plan?</b></summary>
<br />
No. The node works on the self-hosted Community Edition of n8n.
</details>

<details>
<summary><b>Do I have to share my social media passwords?</b></summary>
<br />
No. You connect accounts in PublishQ through each platform's official sign-in. n8n only gets a PublishQ API key, and you can limit it to the scopes your workflow needs.
</details>

<details>
<summary><b>Will posting through n8n hurt my reach?</b></summary>
<br />
No. Posts go out through each platform's official API, the same way as posts made in PublishQ.
</details>

<details>
<summary><b>What happens if a post fails?</b></summary>
<br />
PublishQ retries it. If it still fails, you get a notification with the error the platform returned, and <b>Post → Get</b> shows it in <code>errorMessage</code>.
</details>

## Other ways to use PublishQ

The same [REST API](https://publishq.com/docs) powers the [ChatGPT app](https://chatgpt.com/plugins/plugin_asdk_app_6af5820b3b608191862db26cd0891b5e), the [MCP server](https://publishq.com/docs/mcp), the [CLI](https://www.npmjs.com/package/@publishq/cli) and the [SDK](https://www.npmjs.com/package/@publishq/sdk).

## Who builds it

I'm <a href="https://alexand.ro"><img src="https://alexand.ro/assets/images/alexandro.jpg" width="20" height="20" align="top" alt="" /> Alexandro</a>. I left my software engineer job at [Amazon](https://alexand.ro/2019/01/the-tipping-point/) to build tools I need myself, and PublishQ is one of them. I use it every day to publish my own videos and posts, so if something breaks, my content stops going out too.

## Support

For bugs, feature requests or questions, go to [publishq.com/support](https://publishq.com/support).

## License

[MIT](LICENSE)
