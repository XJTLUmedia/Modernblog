# Optional Next.js blog

The original ModernBlog application remains available for existing installations. The [standalone widget](../README.md) runs without this application, its database or its AI providers.

The blog uses Next.js 16, React, Prisma and Tailwind. A new or edited blog post accepts approved quiz JSON or one reflection prompt per line. Use the quiz editor at `/learn/studio.html` to prepare JSON with the same Markdown as the post. Reading an article and checking an answer do not call a model. Existing text prompts are shown as open reflection questions after the article.

The following notes cover the older platform. Review its server authentication, environment variables, logs and deployment configuration separately before exposing it publicly. The public widget demo deploys only the static files.

## Installation and Setup

### 1. Environment Setup

Clone the repository and install dependencies using npm:

```bash
npm install

```

### 2. Database Initialization

Copy `.env.example` to `.env` and configure a new database and admin credentials.

Generate the Prisma client and push the schema to your database:

```bash
npm run db:generate
npm run db:push

```

Create admin account (requires `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env`):

```bash
npx prisma db seed
```

Check if admin exist (optional):

```bash
npx prisma studio
```

### 3. Development Server

Start the local development environment:

```bash
npm run dev
```

The application will be accessible at `http://localhost:3000`.

---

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
