# Optional Next.js blog

The original ModernBlog application remains available for existing installations. The [standalone widget](../README.md) runs without this application, its database or its AI providers.

The blog uses Next.js 16, React, Prisma and Tailwind. A new or edited blog post accepts approved quiz JSON or one reflection prompt per line. Use the quiz editor at `/learn/studio.html` to prepare JSON with the same Markdown as the post. Reading an article and checking an answer do not call a model. Existing text prompts are shown as open reflection questions after the article.

## Running the optional blog

Use Node.js 22.17 or later in the Node 22 line and npm. The widget, quiz editor and extension can also run independently from the extracted static download.

For a new installation, copy `.env.example` to `.env`. Keep the SQLite URL for a local database, then set a private `ADMIN_EMAIL` and `ADMIN_PASSWORD`. Use at least eight characters and no more than 72 UTF-8 bytes. Leave optional provider fields blank unless you use them.

```sh
npm ci
npm run db:migrate
npm run db:seed
npm run dev
```

Open [the local lesson](http://localhost:3000/learn), [the quiz editor](http://localhost:3000/learn/studio.html) or [sign in](http://localhost:3000/auth/login) to manage posts. Set **Memorization Mode** and **Active Recall** in admin settings to offer practice on posts and garden notes. Turning off **Spaced Repetition** stops reads and writes to the browser’s review schedule. It leaves earlier records in place.

On the new-post and edit screens, choose **Preview** to try a draft with the actual reader. A blank quiz field uses the article text. You can save the automatic draft with its supporting paragraphs for review in Studio. Preview answers stay out of your saved schedule. Return to editing to switch between a private draft and a published post.

### Existing installations

Back up the database and check the configured provider before migration. The SQLite migration adds a session table and a revision number on each post. An existing SQLite installation with tracked migrations can use `npm run db:migrate` after `npm ci`. A database created using schema push without a migration history needs a matching baseline first. For PostgreSQL, generate and review a provider-specific migration separately. The repository ships SQLite migrations.

Run `npm run db:seed` only to create or intentionally reset the administrator. It changes the selected account’s password and role and closes its existing sessions. For normal upgrades skip seeding. Log in again after upgrading from legacy cookies. No database is used by the standalone widget or extension.

### Production settings

- Set `APP_ORIGIN` to the full HTTPS origin, including any nonstandard port. The proxy compares browser writes with this origin. Configure Google login or email recovery only when the corresponding services are available.
- `npm run build` includes the static site and the blog. A standalone Next deployment must include `public/` and `.next/static/` alongside the generated server. With a full checkout, use `npm start`. In containers build for the selected database provider and use a persistent, writable SQLite path under `/data` if applicable.
- Use an independent 32-byte random secret encoded as unpadded base64url in `MODERNBLOG_KEY_ENCRYPTION_SECRET` to enable personal provider key storage. Keep the secret in a protected deployment configuration. Losing it makes saved keys unreadable. In **Account Settings → API Keys**, migrate or remove old unencrypted keys and rotate any credentials that may have been exposed.
- Server provider credentials are restricted to administrators by default. `MODERNBLOG_SHARE_PROVIDER_KEYS=true` explicitly enables them for signed-in readers. Browser search uses local ranking unless the reader selects OpenAI. Generating quizzes on a page or in Studio uses no provider. Optional account tools may send submitted material to the configured service and save results in the account.
- Deploy the static package or a clean source archive. Old repository revisions may contain local configuration, logs and data. Check your own deployment secrets before making this server public.

## MCP Server — Control Your Blog with AI

ModernBlog ships with a built-in **MCP (Model Context Protocol) server** integrated directly into the Next.js application. Any MCP-compatible AI assistant — VS Code Copilot, Claude Desktop, Cursor, or custom agents — can read, write, and manage your blog through natural conversation.

### Two Transport Modes

| Mode | Endpoint | Use Case |
|------|----------|----------|
| **HTTP (Streamable)** | `http://localhost:3000/personal-blog-mcp-server` | Remote clients, web-based agents, multi-session |
| **Stdio** | `npx tsx scripts/mcp-stdio.ts` | VS Code, Claude Desktop, local dev |

Both modes share the same 63 tools and auth system via the shared code in `src/lib/mcp/`.

### Why Use MCP?

| Benefit | Description |
|---------|-------------|
| **Conversational Blogging** | Draft, edit, and publish posts by talking to your AI assistant — no dashboard clicking required. |
| **AI-Powered Workflows** | Chain tools together: generate a draft → summarize → publish → share. All in one conversation. |
| **Full Admin Control** | Manage posts, projects, garden notes, hub content, and site settings entirely through AI tools. |
| **Session Introspection** | `auth_whoami` instantly shows your current login state — no guessing if you're authenticated. |

### Quick Setup

No separate install needed — the MCP server is part of the main project. Just start the Next.js app:

```bash
npm install
npm run dev    # MCP HTTP endpoint is live at /personal-blog-mcp-server
```

### VS Code / GitHub Copilot

A `.vscode/mcp.json` is already included with both transport modes:

```json
{
  "servers": {
    "personal-blog": {
      "type": "stdio",
      "command": "npx",
      "args": ["tsx", "${workspaceFolder}/scripts/mcp-stdio.ts"],
      "env": { "BLOG_API_URL": "http://localhost:3000" }
    },
    "personal-blog-http": {
      "type": "http",
      "url": "http://localhost:3000/personal-blog-mcp-server"
    }
  }
}
```

### Claude Desktop

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "personal-blog": {
      "command": "npx",
      "args": ["tsx", "/path/to/personal_blog/scripts/mcp-stdio.ts"],
      "env": {
        "BLOG_API_URL": "https://your-blog.com"
      }
    }
  }
}
```

### How It Works

1. **Start a session** — The AI calls `auth_login` with your credentials. Session cookies are stored automatically.
2. **Use any tool** — Ask the AI to list posts, create a garden note, update settings, etc. Each tool maps to one API endpoint.
3. **Admin tools are gated** — If you login as a regular user, admin-only tools (create post, manage settings) return a clear "insufficient privileges" error. Login with an admin account to unlock them.
4. **Check your session** — Call `auth_whoami` at any time to see if you're logged in, what role you have, and whether admin tools are available.

### Available Tool Categories

| Category | Examples | Access |
|----------|----------|--------|
| **System** | `health_check`, `system_status`, `system_stats` | Public |
| **Auth** | `auth_login`, `auth_logout`, `auth_whoami`, `auth_check` | Public |
| **Posts** | `list_posts`, `get_post`, `react_to_post` | Public / Auth |
| **Projects** | `list_projects`, `get_project` | Public |
| **Garden** | `list_garden_notes`, `get_garden_note` | Public |
| **Comments** | `list_comments`, `create_comment` | Auth |
| **AI Services** | `ai_text_generate`, `ai_web_search`, `ai_mnemonic_generate`, ... | Mixed |
| **User** | `get_user_profile`, `update_user_profile`, `toggle_bookmark`, ... | Auth |
| **Admin** | `admin_create_post`, `admin_update_hub`, `admin_update_settings`, ... | Admin |

> Full tool reference with input schemas is available in [`mcp-server/SKILL.md`](../mcp-server/SKILL.md). MCP source code lives in `src/lib/mcp/`.
