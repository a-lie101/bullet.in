import { config } from '../config.js';

// A failed GitHub request. status is GitHub's HTTP status, or 0 when GitHub
// couldn't be reached. Routes turn it into their own error: never a 401,
// which the board reads as "you're signed out of bullet.in".
export class GitHubError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }

  get tokenRejected(): boolean {
    return this.status === 401;
  }
}

export interface GitHubIssue {
  id: number;
  number: number;
  title: string;
  body: string | null;
  state: 'open' | 'closed';
  html_url: string;
  labels: Array<string | { name?: string | null }>;
  assignees?: Array<{ login: string }> | null;
  repository_url: string;
  repository?: { full_name: string } | null;
  pull_request?: unknown;
}

const TIMEOUT_MS = 15_000;
// 10 pages of 100: the most open issues one sync imports.
const MAX_PAGES = 10;

function describeFailure(response: Response): string {
  const { status } = response;
  if (status === 401) return 'GitHub rejected the token. It may have expired or been revoked.';
  const rateLimited =
    status === 429 || (status === 403 && (response.headers.get('x-ratelimit-remaining') === '0' || response.headers.has('retry-after')));
  if (rateLimited) return "GitHub's rate limit was reached. The next sync will try again.";
  if (status === 403) return 'GitHub refused the request. The token may be missing a scope.';
  return `GitHub answered with an error (HTTP ${status}).`;
}

// Only follow "next" links on GitHub's own API, so the token can't be sent elsewhere.
function nextPage(link: string | null): string | null {
  const match = link?.match(/<([^>]+)>;\s*rel="next"/);
  if (!match?.[1]) return null;
  try {
    const url = new URL(match[1]);
    return url.origin === new URL(config.githubApiUrl).origin ? url.toString() : null;
  } catch {
    return null;
  }
}

async function get(token: string, url: string): Promise<{ data: unknown; next: string | null }> {
  let response: Response;
  try {
    response = await fetch(url, {
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'bullet.in',
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new GitHubError(0, "Couldn't reach GitHub. The next sync will try again.");
  }
  if (!response.ok) throw new GitHubError(response.status, describeFailure(response));
  return { data: await response.json(), next: nextPage(response.headers.get('link')) };
}

// The account the token belongs to.
export async function getViewer(token: string): Promise<{ login: string }> {
  const { data } = await get(token, `${config.githubApiUrl}/user`);
  const login = (data as { login?: unknown }).login;
  if (typeof login !== 'string') throw new GitHubError(502, 'GitHub sent an unexpected answer.');
  return { login };
}

// Open issues assigned to the token's account, in every repository it can see.
// Pull requests are left out. `complete` is false if there were more than one
// sync imports.
export async function listOpenAssignedIssues(token: string): Promise<{ issues: GitHubIssue[]; complete: boolean }> {
  const issues: GitHubIssue[] = [];
  let url: string | null = `${config.githubApiUrl}/issues?filter=assigned&state=open&per_page=100`;
  for (let page = 0; url && page < MAX_PAGES; page++) {
    const result: { data: unknown; next: string | null } = await get(token, url);
    for (const item of result.data as GitHubIssue[]) {
      if (!item.pull_request) issues.push(item);
    }
    url = result.next;
  }
  return { issues, complete: url === null };
}

// One issue, or null if it's gone or the token can no longer see it.
export async function getIssue(token: string, repo: string, number: number): Promise<GitHubIssue | null> {
  const [owner, name] = repo.split('/');
  if (!owner || !name) return null;
  const url = `${config.githubApiUrl}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/issues/${number}`;
  try {
    return (await get(token, url)).data as GitHubIssue;
  } catch (error) {
    if (error instanceof GitHubError && (error.status === 404 || error.status === 410)) return null;
    throw error;
  }
}

// owner/name for an issue from either endpoint.
export function repoOf(issue: GitHubIssue): string {
  if (issue.repository?.full_name) return issue.repository.full_name;
  const match = issue.repository_url.match(/\/repos\/([^/]+\/[^/]+)$/);
  return match?.[1] ?? 'unknown/unknown';
}
