const fs = require('node:fs');
const path = require('node:path');

const DEFAULT_ARTICLES_DIR = path.join(__dirname, '../data/articles');
const DEFAULT_ISSUES_DIR = path.join(__dirname, '../data/issues');

function loadJsonDirectory(directory, logger = console) {
  if (!fs.existsSync(directory)) {
    logger.warn(`[NZT] Directory does not exist: ${directory}`);
    return [];
  }

  return fs.readdirSync(directory)
    .filter((file) => file.endsWith('.json'))
    .sort()
    .map((file) => {
      try {
        return JSON.parse(fs.readFileSync(path.join(directory, file), 'utf8'));
      } catch (error) {
        logger.error(`[NZT] Failed to load ${file}: ${error.message}`);
        return null;
      }
    })
    .filter(Boolean);
}

// Content is loaded once per application startup, matching the Git/PM2
// publishing workflow. Restart the process after adding or changing JSON.
function createContentStore({
  articlesDir = DEFAULT_ARTICLES_DIR,
  issuesDir = DEFAULT_ISSUES_DIR,
  logger = console,
} = {}) {
  const articles = loadJsonDirectory(articlesDir, logger);
  const issues = loadJsonDirectory(issuesDir, logger)
    .sort((a, b) => new Date(b.published) - new Date(a.published));

  function indexBySlug(items, label) {
    const result = new Map();
    for (const item of items) {
      if (!item.slug) {
        logger.warn(`[NZT] ${label} without a slug`);
        continue;
      }
      if (result.has(item.slug)) logger.warn(`[NZT] Duplicate ${label} slug: ${item.slug}`);
      result.set(item.slug, item);
    }
    return result;
  }

  const articlesBySlug = indexBySlug(articles, 'article');
  const issuesBySlug = indexBySlug(issues, 'issue');
  const getArticle = (slug) => articlesBySlug.get(slug);
  const getIssue = (slug) => issuesBySlug.get(slug);

  function hydrateIssue(issue) {
    if (!issue) return null;
    return {
      ...issue,
      lead: getArticle(issue.lead),
      secondary: (issue.secondary || []).map(getArticle).filter(Boolean),
      sections: (issue.sections || []).map((section) => ({
        ...section,
        stories: (section.stories || []).map(getArticle).filter(Boolean),
      })),
    };
  }

  return { articles, issues, getArticle, getIssue, hydrateIssue };
}

module.exports = { createContentStore, loadJsonDirectory };
