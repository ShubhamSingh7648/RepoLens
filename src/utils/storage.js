const WORKSPACE_KEY = 'repolens_workspaces';
const TOKEN_KEY = 'repolens_github_token';
const GEMINI_KEY = 'repolens_gemini_key';

/**
 * Ensures a chrome.storage.local API exists before use.
 * @returns {chrome.storage.StorageArea}
 */
function getStorageArea() {
  if (!globalThis.chrome?.storage?.local) {
    throw new Error('chrome.storage.local is not available in this context.');
  }
  return globalThis.chrome.storage.local;
}

/**
 * Reads the full workspace object map from Chrome storage.
 * @returns {Promise<Record<string, any>>}
 */
async function readWorkspaceMap() {
  const storage = getStorageArea();
  const result = await storage.get(WORKSPACE_KEY);
  return result?.[WORKSPACE_KEY] || {};
}

/**
 * Writes the full workspace object map to Chrome storage.
 * @param {Record<string, any>} workspaces
 * @returns {Promise<void>}
 */
async function writeWorkspaceMap(workspaces) {
  const storage = getStorageArea();
  await storage.set({ [WORKSPACE_KEY]: workspaces });
}

/**
 * Saves a workspace profile under a repository key.
 * @param {string} repoKey
 * @param {{repoKey: string, devCommand: string, localUrl: string, docsUrl: string, notes: string, savedAt: number}} profile
 * @returns {Promise<void>}
 */
export async function saveWorkspace(repoKey, profile) {
  const workspaces = await readWorkspaceMap();
  workspaces[repoKey] = profile;
  await writeWorkspaceMap(workspaces);
}

/**
 * Loads a workspace profile by repository key.
 * @param {string} repoKey
 * @returns {Promise<any | null>}
 */
export async function loadWorkspace(repoKey) {
  const workspaces = await readWorkspaceMap();
  return workspaces[repoKey] || null;
}

/**
 * Deletes a workspace profile for a repository key.
 * @param {string} repoKey
 * @returns {Promise<void>}
 */
export async function deleteWorkspace(repoKey) {
  const workspaces = await readWorkspaceMap();
  delete workspaces[repoKey];
  await writeWorkspaceMap(workspaces);
}

/**
 * Returns all saved workspace profiles.
 * @returns {Promise<Record<string, any>>}
 */
export async function getAllWorkspaces() {
  return readWorkspaceMap();
}

/**
 * Saves GitHub token used for higher API rate limits.
 * @param {string} token
 * @returns {Promise<void>}
 */
export async function saveGithubToken(token) {
  const storage = getStorageArea();
  await storage.set({ [TOKEN_KEY]: token });
}

/**
 * Loads GitHub token from Chrome storage.
 * @returns {Promise<string>}
 */
export async function loadGithubToken() {
  const storage = getStorageArea();
  const result = await storage.get(TOKEN_KEY);
  return result?.[TOKEN_KEY] || '';
}

/**
 * Saves Gemini API key to Chrome storage.
 * @param {string} key
 * @returns {Promise<void>}
 */
export async function saveGeminiKey(key) {
  const storage = getStorageArea();
  await storage.set({ [GEMINI_KEY]: key });
}

/**
 * Loads Gemini API key from Chrome storage.
 * @returns {Promise<string>}
 */
export async function loadGeminiKey() {
  const storage = getStorageArea();
  const result = await storage.get(GEMINI_KEY);
  return result?.[GEMINI_KEY] || '';
}
