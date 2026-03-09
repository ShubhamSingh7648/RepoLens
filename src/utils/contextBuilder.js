import { fetchFileContent } from '../api/github';

const MAX_FILE_CHARS = 8000;
const MAX_TOTAL_CHARS = 120000;
const AUTO_FETCH_COUNT = 8;

const HIGH_VALUE_FILES = [
  'readme.md',
  'readme',
  'package.json',
  'package-lock.json',
  'cargo.toml',
  'requirements.txt',
  'setup.py',
  'go.mod',
  'dockerfile',
  'docker-compose.yml',
  '.env.example',
  'index.js',
  'index.ts',
  'main.js',
  'main.ts',
  'app.js',
  'app.ts',
  'index.jsx',
  'index.tsx',
  'main.jsx',
  'main.tsx',
  'app.jsx',
  'app.tsx',
  'server.js',
  'server.ts',
];

/**
 * Converts a nested tree object into a flat indented string.
 * @param {{name: string, type: string, children: Record<string, any>}} node
 * @param {number} depth
 * @returns {string}
 */
export function treeToText(node, depth = 0) {
  const indent = '  '.repeat(depth);
  let result = '';

  for (const child of Object.values(node.children || {})) {
    const icon = child.type === 'tree' ? '[DIR]' : '[FILE]';
    result += `${indent}${icon} ${child.name}\n`;
    if (child.type === 'tree') {
      result += treeToText(child, depth + 1);
    }
  }

  return result;
}

/**
 * Scores file path relevance against the question.
 * @param {string} path
 * @param {string} question
 * @returns {number}
 */
function scoreRelevance(path, question) {
  const p = path.toLowerCase();
  const q = question.toLowerCase();
  let score = 0;

  const filename = p.split('/').pop() || '';
  if (q.includes(filename.replace(/\.[^.]+$/, ''))) score += 40;

  const segments = p.split('/');
  for (const seg of segments) {
    if (q.includes(seg) && seg.length > 2) score += 10;
  }

  if (HIGH_VALUE_FILES.includes(filename.toLowerCase())) score += 25;

  if (['index', 'main', 'app', 'server'].some((k) => filename.startsWith(k))) {
    score += 15;
  }

  const folderKeywords = {
    auth: ['auth', 'login', 'signup', 'session', 'token', 'user'],
    api: ['api', 'fetch', 'request', 'endpoint', 'route'],
    component: ['component', 'ui', 'render', 'jsx', 'tsx'],
    config: ['config', 'env', 'setting', 'option'],
    test: ['test', 'spec', 'jest', 'vitest'],
    style: ['style', 'css', 'theme', 'color'],
    util: ['util', 'helper', 'format', 'parse'],
  };

  for (const [folder, keywords] of Object.entries(folderKeywords)) {
    if (keywords.some((k) => q.includes(k)) && p.includes(folder)) {
      score += 20;
    }
  }

  return score;
}

/**
 * Finds all blob file paths recursively from tree.
 * @param {{children: Record<string, any>}} node
 * @returns {string[]}
 */
function getAllFilePaths(node) {
  const paths = [];

  function walk(current) {
    for (const child of Object.values(current.children || {})) {
      if (child.type === 'blob') {
        paths.push(child.path);
      } else {
        walk(child);
      }
    }
  }

  walk(node);
  return paths;
}

/**
 * Builds a complete system prompt for Gemini based on repo tree and relevant files.
 * @param {string} owner
 * @param {string} repo
 * @param {{name: string, type: string, children: Record<string, any>}} tree
 * @param {Array<{path: string, type: string}>} rawItems
 * @param {string} question
 * @param {string|null} token
 * @returns {Promise<string>}
 */
export async function buildContext(owner, repo, tree, rawItems, question, token = null) {
  const allPaths = getAllFilePaths(tree);
  const treeText = treeToText(tree);

  const ranked = allPaths
    .map((path) => ({ path, score: scoreRelevance(path, question) }))
    .sort((a, b) => b.score - a.score);

  const toFetch = ranked.slice(0, AUTO_FETCH_COUNT).map((r) => r.path);

  let totalChars = 0;
  const fileContents = [];

  for (const path of toFetch) {
    if (totalChars >= MAX_TOTAL_CHARS) break;
    try {
      const content = await fetchFileContent(owner, repo, path, token);
      const trimmed = content.slice(0, MAX_FILE_CHARS);
      fileContents.push({
        path,
        content: trimmed,
        truncated: content.length > MAX_FILE_CHARS,
      });
      totalChars += trimmed.length;
    } catch {
      // Skip files that cannot be fetched.
    }
  }

  const fileSection =
    fileContents.length > 0
      ? fileContents
          .map(({ path, content, truncated }) => {
            const suffix = truncated ? ' (truncated)' : '';
            return `\n--- FILE: ${path}${suffix} ---\n${content}\n--- END OF FILE ---`;
          })
          .join('\n')
      : '\n(No file contents loaded - answer based on tree structure only.)';

  return `You are an expert software engineer analyzing the GitHub repository "${owner}/${repo}".

You have been given:
1. The complete file and folder structure of this repository
2. The content of relevant files for the user's question

Answer questions accurately and helpfully.
Reference real file names, functions, and implementation details when possible.
If something is not shown in context, say so clearly.
Format code examples with markdown code blocks.

================================================================
REPOSITORY: ${owner}/${repo}
TOTAL FILES: ${allPaths.length}
RAW ITEMS: ${rawItems.length}
================================================================

FULL REPOSITORY STRUCTURE:
${treeText}

================================================================
RELEVANT FILE CONTENTS (${fileContents.length} files loaded):
================================================================
${fileSection}

================================================================
Now answer the user's question about this repository.
`;
}
