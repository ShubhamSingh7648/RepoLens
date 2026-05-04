const GITHUB_API_BASE = 'https://api.github.com';
const MAX_PREVIEW_FILE_SIZE_BYTES = 1024 * 1024;

/**
 * Error type used for GitHub API operations.
 */
export class GitHubApiError extends Error {
  /**
   * @param {string} message
   * @param {{status?: number, code?: string, resetAt?: number|null}} details
   */
  constructor(message, details = {}) {
    super(message);
    this.name = 'GitHubApiError';
    this.status = details.status ?? null;
    this.code = details.code ?? null;
    this.resetAt = details.resetAt ?? null;
  }
}

/**
 * Returns owner and repo values from the current GitHub URL.
 * @returns {{owner: string, repo: string} | null}
 */
export function getRepoFromURL() {
  const parts = window.location.pathname.split('/').filter(Boolean);
  if (parts.length < 2) {
    return null;
  }

  return { owner: parts[0], repo: parts[1] };
}

/**
 * Builds standard GitHub API request headers.
 * @param {string | null} token
 * @returns {HeadersInit}
 */
function buildHeaders(token = null) {
  const headers = {
    Accept: 'application/vnd.github.v3+json',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return headers;
}

/**
 * Handles response status errors with user-friendly messages.
 * @param {Response} response
 * @param {string} purpose
 */
function throwForResponse(response, purpose) {
  if (response.ok) {
    return;
  }

  const status = response.status;
  const resetHeader = response.headers.get('X-RateLimit-Reset');
  const resetAt = resetHeader ? Number(resetHeader) * 1000 : null;
  const resetText = resetAt ? new Date(resetAt).toLocaleString() : 'unknown reset time';

  if (status === 403 || status === 429) {
    throw new GitHubApiError(`GitHub rate limit reached. Try again after ${resetText}.`, {
      code: 'RATE_LIMIT',
      resetAt,
      status,
    });
  }

  if (status === 404) {
    throw new GitHubApiError('Repository or file not found. It may be private or unavailable.', {
      code: 'NOT_FOUND',
      status,
    });
  }

  if (status === 401) {
    throw new GitHubApiError('GitHub token is invalid or expired. Update it in RepoLens settings.', {
      code: 'AUTH_ERROR',
      status,
    });
  }

  if (status >= 500) {
    throw new GitHubApiError('GitHub is having server issues right now. Please retry shortly.', {
      code: 'SERVER_ERROR',
      status,
    });
  }

  throw new GitHubApiError(`GitHub API error (${status}) while ${purpose}.`, {
    code: 'UNKNOWN_HTTP_ERROR',
    status,
  });
}

/**
 * Performs a GitHub request and falls back to unauthenticated mode when token auth fails.
 * This keeps public repos working even if a saved token has expired.
 * @param {string} url
 * @param {string | null} token
 * @param {string} purpose
 * @returns {Promise<Response>}
 */
async function fetchWithAuthFallback(url, token, purpose) {
  try {
    return await safeFetch(url, { headers: buildHeaders(token) }, purpose);
  } catch (error) {
    const isAuthFailure =
      token &&
      error instanceof GitHubApiError &&
      (error.status === 401 || error.code === 'AUTH_ERROR');

    if (!isAuthFailure) {
      throw error;
    }

    return safeFetch(url, { headers: buildHeaders(null) }, `${purpose} without token`);
  }
}

/**
 * Wraps fetch to normalize network-level failures.
 * @param {string} url
 * @param {RequestInit} options
 * @param {string} purpose
 * @returns {Promise<Response>}
 */
async function safeFetch(url, options, purpose) {
  try {
    const response = await fetch(url, options);
    throwForResponse(response, purpose);
    return response;
  } catch (error) {
    if (error instanceof GitHubApiError) {
      throw error;
    }

    throw new GitHubApiError('Network error while contacting GitHub. Check your connection and retry.', {
      code: 'NETWORK_ERROR',
    });
  }
}

/**
 * Fetches repository tree recursively; falls back to top-level lazy mode if truncated.
 * @param {string} owner
 * @param {string} repo
 * @param {string | null} token
 * @returns {Promise<{items: Array<{path: string, type: 'blob'|'tree', sha: string, size?: number}>, lazyMode: boolean, message: string | null}>}
 */
export async function fetchRepoTreeDetailed(owner, repo, token = null) {
  const recursiveUrl = `${GITHUB_API_BASE}/repos/${owner}/${repo}/git/trees/HEAD?recursive=1`;
  const recursiveResponse = await fetchWithAuthFallback(recursiveUrl, token, 'fetching repository tree');
  const recursiveData = await recursiveResponse.json();
  const recursiveItems = recursiveData?.tree ?? [];

  if (!recursiveData?.truncated) {
    return { items: recursiveItems, lazyMode: false, message: null };
  }

  const topLevelUrl = `${GITHUB_API_BASE}/repos/${owner}/${repo}/git/trees/HEAD`;
  const topLevelResponse = await fetchWithAuthFallback(topLevelUrl, token, 'loading top-level tree');
  const topLevelData = await topLevelResponse.json();
  const topLevelItems = topLevelData?.tree ?? [];

  return {
    items: topLevelItems,
    lazyMode: true,
    message: 'Repository is too large for full recursive fetch. Showing top-level tree only.',
  };
}

/**
 * Backward-compatible tree fetch helper that returns items only.
 * @param {string} owner
 * @param {string} repo
 * @param {string | null} token
 * @returns {Promise<Array<{path: string, type: 'blob'|'tree', sha: string, size?: number}>>}
 */
export async function fetchRepoTree(owner, repo, token = null) {
  const result = await fetchRepoTreeDetailed(owner, repo, token);
  return result.items;
}

/**
 * Fetches and decodes file content for a path in a repository.
 * @param {string} owner
 * @param {string} repo
 * @param {string} path
 * @param {string | null} token
 * @returns {Promise<string>}
 */
export async function fetchFileContent(owner, repo, path, token = null) {
  const encodedPath = path
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  const url = `${GITHUB_API_BASE}/repos/${owner}/${repo}/contents/${encodedPath}`;
  const response = await fetchWithAuthFallback(url, token, 'fetching file content');
  const data = await response.json();

  if ((data?.size ?? 0) > MAX_PREVIEW_FILE_SIZE_BYTES) {
    throw new GitHubApiError('File is larger than 1MB and preview is disabled for performance.', {
      code: 'FILE_TOO_LARGE',
      status: response.status,
    });
  }

  const rawContent = data?.content ?? '';
  return atob(rawContent.replace(/\n/g, ''));
}
