# n8n-nodes-publishq

This is an n8n community node for [PublishQ](https://publishq.com). It lets you create, schedule and publish social media posts from your n8n workflows.

PublishQ schedules and publishes posts to X, Instagram, Facebook, LinkedIn, YouTube, TikTok, Threads and Bluesky from one place.

[n8n](https://n8n.io/) is a [fair-code licensed](https://docs.n8n.io/sustainable-use-license/) workflow automation platform.

[Installation](#installation) · [Operations](#operations) · [Credentials](#credentials) · [Usage](#usage) · [Resources](#resources)

## Installation

Follow the [installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) in the n8n community nodes documentation and install `n8n-nodes-publishq`.

## Operations

**Post**

- Create: post to one or more accounts now, at a scheduled time, or as a draft
- Get
- Get Many
- Update: change the content, media, accounts or time of a draft or scheduled post
- Remove Account: stop a post from being published to one of its accounts
- Delete

**Media**

- Upload: upload a file from a binary field so you can attach it to posts. Files of any size up to your plan's limit work.
- Get
- Get Many
- Move: move files to a folder
- Delete

**Media Folder**

- Get Many
- Rename
- Get Delete Preview: count what deleting a folder would remove
- Delete: delete a folder and everything in it

**Account**

- Get Many: list your connected social accounts, filtered by platform or workspace
- Get TikTok Creator Info: the privacy levels and interaction settings a TikTok account can post with

**Workspace**

- Create
- Get
- Get Many

## Credentials

1. Sign in to PublishQ, or [create an account](https://publishq.com/register).
2. Open [API Keys](https://publishq.com/app/api-keys) and create a key. Give it the scopes your workflow needs:
   - `accounts:read` to pick accounts (also used to test the credential)
   - `posts:read` and `posts:write` for posts
   - `media:read` and `media:write` for media
   - `workspaces:read` and `workspaces:write` for workspaces
3. In n8n, create a **PublishQ API** credential and paste the key.

## Usage

**Post with an image.** Fetch or create the file (for example with an HTTP Request node), then use **Media > Upload**. Pass the returned `id` to **Post > Create** under **Additional Fields > Media IDs**. Separate several IDs with commas.

**Scheduling.** Choose **Publish > At a Scheduled Time** and set **Scheduled At**. A date without a time zone uses the workflow's time zone. Expressions such as `{{ $now.plus(1, 'day').toISO() }}` work too.

**Different text or settings per account.** Under **Additional Fields > Account Overrides**, pick one of the selected accounts and set its own content, media or platform settings. Platform settings are JSON, for example `{"privacyStatus": "unlisted"}` for YouTube or `{"contentType": "story"}` for Instagram. The [API reference](https://publishq.com/docs-scalar) lists the settings for every platform.

**Posting to TikTok.** TikTok needs its settings on every post. Run **Account > Get TikTok Creator Info** first and pick a `privacyLevel` from `privacyLevelOptions`. Then add an account override for the TikTok account with settings such as `{"privacyLevel": "PUBLIC_TO_EVERYONE", "disableComment": false, "disableDuet": false, "disableStitch": false, "brandContentToggle": false, "brandOrganicToggle": false}`.

**Deleting a folder.** Run **Media Folder > Get Delete Preview** and pass its `fileCount` to **Delete** as **Expected File Count**. If files were added or removed in between, nothing is deleted.

## Resources

- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)
- [PublishQ documentation](https://publishq.com/docs)
- [PublishQ API reference](https://publishq.com/docs-scalar)
