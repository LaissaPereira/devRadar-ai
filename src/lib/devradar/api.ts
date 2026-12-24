export type Profile = {
  role: string
  experience: string
  languages: string[]
  frameworks: string[]
  interests: string[]
  goal: string
}

export type Discovery = {
  id: string
  title: string
  repository: string
  version: string
  publishedAt: string
  sourceUrl: string
  releaseNotes: string
  summary: string | null
  tags: string[]
  matchedTags: string[]
  useCase: string | null
  saved: boolean
}

export type ChatInput = {
  releaseId: string
  question: string
  history: {
    role: 'user' | 'assistant'
    content: string
  }[]
}
export type ChatReply = {
  answer: string
  sourceUrl: string
  limitations: string[]
}


export type ErrorBody = {
  error: {
    code: string
    message: string
  }
}

export class ApiError extends Error {
  status: number
  code: string

  constructor(
    status: number,
    code: string,
    message: string
  ) {
    super(message)
    this.status = status
    this.code = code
  }
}

export interface RadarApi {
  getProfile(): Promise<Profile | null>

  putProfile(profile: Profile): Promise<Profile>

  feed(q?: string): Promise<Discovery[]>

  detail(id: string): Promise<Discovery>

  bookmarks(): Promise<Discovery[]>

  setSaved(
    id: string,
    saved: boolean
  ): Promise<{ id: string, saved: boolean }>

  ask(input: ChatInput): Promise<ChatReply>
}

export const sampleProfile: Profile = {
  role: 'Full-stack developer',
  experience: 'Junior',
  languages: ['TypeScript', 'C#', 'Swift'],
  frameworks: ['Next.js', 'React', '.NET'],
  interests: ['AI', 'MCP', 'Gaming', 'iOS'],
  goal: 'AI engineering'
}

const fixtures: Discovery[] = [
  {
    id: 'mcp-db',
    title: 'MCP server for database testing',
    repository: 'demo/mcp-db',
    version: '1.0',
    publishedAt: '2026-12-01T10:00:00Z',
    sourceUrl: 'https://example.org/mcp-db',
    releaseNotes:
      'Generates PostgreSQL integration test scenarios.',
    summary:
      'Generate database test scenarios with an AI assistant.',
    tags: ['MCP', 'AI', 'PostgreSQL', 'TypeScript'],
    matchedTags: [],
    useCase:
      'Create an event and check that Prisma can read it back in a test database.',
    saved: false
  },
  {
    id: 'swift-preview',
    title: 'SwiftUI preview helper',
    repository: 'demo/preview',
    version: '2.0',
    publishedAt: '2026-12-02T10:00:00Z',
    sourceUrl: 'https://example.org/preview',
    releaseNotes:
      'Preview an iOS view at different text sizes.',
    summary: null,
    tags: ['Swift', 'iOS'],
    matchedTags: [],
    useCase: null,
    saved: false
  },
  {
    id: 'focus',
    title: 'React focus recorder',
    repository: 'demo/focus',
    version: '1.3',
    publishedAt: '2026-12-03T10:00:00Z',
    sourceUrl: 'https://example.org/focus',
    releaseNotes: 'Records keyboard focus order.',
    summary: 'Check the tab order in a form.',
    tags: ['React', 'Testing'],
    matchedTags: [],
    useCase: 'Check that Tab reaches Save.',
    saved: false
  }
]

export function createMockApi(initial: Profile | null = sampleProfile, signedIn = true) {
  let profile = structuredClone(initial)
  const saved = new Set<string>()

  function requireAccess(needsProfile = true) {
    if (!signedIn) throw new ApiError(401, 'UNAUTHORIZED', 'Please sign in.')
    if (needsProfile && !profile) {
      throw new ApiError(403, 'PROFILE_REQUIRED', 'Complete your profile.')
    }
  }

  function find(id: string) {
    const release = list().find(item => item.id === id)
    if (!release) throw new ApiError(404, 'NOT_FOUND', 'Discovery not found.')
    return release
  }

  function list(q = '') {
    const technologies = profile
      ? [...profile.languages, ...profile.frameworks, ...profile.interests]
      : []
    const tags = new Set(technologies.map(t => t.trim().toLowerCase()))
    const query = q.trim().toLowerCase()

    return structuredClone(fixtures)
      .filter(release => {
        const text = [release.title, release.repository, ...release.tags].join(' ')
        return text.toLowerCase().includes(query)
      })
      .map(release => ({
        ...release,
        saved: saved.has(release.id),
        matchedTags: release.tags.filter(tag => tags.has(tag.toLowerCase()))
      }))
      .sort((a, b) =>
        b.matchedTags.length - a.matchedTags.length ||
        b.publishedAt.localeCompare(a.publishedAt) ||
        a.id.localeCompare(b.id)
      )
  }

  return {
    async getProfile() {
      requireAccess(false)
      return structuredClone(profile)
    },

    async putProfile(p: Profile) {
      requireAccess(false)
      if (![...p.languages, ...p.frameworks, ...p.interests].some(t => t.trim())) {
        throw new ApiError(400, 'INVALID_INPUT', 'Select at least one technology.')
      }
      profile = structuredClone(p)
      return structuredClone(profile)
    },

    async checkFeedAccess() {
      requireAccess()
      return 'Access granted!'
    },

    async feed(q?: string) {
      requireAccess()
      return list(q)
    },

    async detail(id: string) {
      requireAccess()
      return find(id)
    },

    async bookmarks() {
      requireAccess()
      return list().filter(release => release.saved)
    },

    async setSaved(id: string, isSaved: boolean) {
      requireAccess()
      find(id)
      if (isSaved) saved.add(id)
      else saved.delete(id)
      return { id, saved: isSaved }
    },

    async ask(input: ChatInput): Promise<ChatReply> {
      requireAccess()
      const release = find(input.releaseId)
      if (!input.question.trim()) {
        throw new ApiError(400, 'INVALID_INPUT', 'Ask a question.')
      }
      return {
        answer: `Based on the release notes: ${release.releaseNotes}`,
        sourceUrl: release.sourceUrl,
        limitations: ['Answers use the release notes only.']
      }
    }
  }
}

// Client side: the same RadarApi, backed by fetch.
export function createHttpApi(baseUrl: string, token?: string): RadarApi {
  async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const response = await fetch(baseUrl + path, {
      method,
      headers: {
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...(body === undefined ? {} : { 'content-type': 'application/json' })
      },
      body: body === undefined ? undefined : JSON.stringify(body)
    })
    const data = await response.json()
    if (!response.ok) {
      const { code, message } = (data as ErrorBody).error
      throw new ApiError(response.status, code, message)
    }
    return data as T
  }

  return {
    getProfile: () => request('GET', '/api/profile'),
    putProfile: profile => request('PUT', '/api/profile', profile),
    feed: q => request('GET', `/api/feed${q === undefined ? '' : `?q=${encodeURIComponent(q)}`}`),
    detail: releaseId => request('GET', `/api/discoveries/${encodeURIComponent(releaseId)}`),
    bookmarks: () => request('GET', '/api/bookmarks'),
    setSaved: (releaseId, isSaved) =>
      request(isSaved ? 'PUT' : 'DELETE', `/api/bookmarks/${encodeURIComponent(releaseId)}`),
    ask: chat => request('POST', '/api/chat', chat)
  }
}

const input: ChatInput = {
  releaseId: "mcp-db",
  question: "Can I use it with Prisma?",
  history: [
    {
      role: "user",
      content: "What is this tool?"
    },
    {
      role: "assistant",
      content: "It helps generate database integration tests."
    }
  ]
};

const reply: ChatReply = {
  answer:
    "You could use this tool to generate integration tests for Prisma.",

  sourceUrl: "https://example.org/mcp-db",

  limitations: [
    "Prisma compatibility is unverified.",
    "A separate test database is recommended."
  ]
};

