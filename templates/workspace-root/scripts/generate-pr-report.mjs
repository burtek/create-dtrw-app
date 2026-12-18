import fs from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';

import { loadConfigFromFile } from 'vite';
import 'vitest/config';


const CONFIG = {
  /** @type {boolean} */
  detailedTestResults: false,
  /** @type {'link' | 'list'} */
  coveragePerFileMode: 'link'
}

const PACKAGES_PATH = path.resolve('packages');
const OUTPUT_COVERAGE_DIR = path.resolve('coverage');
const OUTPUT_COMMENT_PATH = path.join(OUTPUT_COVERAGE_DIR, 'pr-comment.md');
const existsOrNull = async (/** @type {string} */ filePath) =>
    ((await stat(filePath, { throwIfNoEntry: false }))?.isFile()) ? filePath : null;
const loadPackageCoverageConfig = async (/** @type {string} */ packagePath) => {
  const configCandidates = ['vitest.config.ci.mts', 'vitest.config.mts', 'vite.config.mts'];
  for (const candidate of configCandidates) {
    const configPath = path.join(packagePath, candidate);
    if (!(await existsOrNull(configPath))) continue;
    try {
      const loaded = await loadConfigFromFile({ command: 'serve', mode: 'test' }, configPath);
      if (loaded?.config) {
        return {
          thresholds: loaded.config.test?.coverage?.thresholds ?? null,
          watermarks: loaded.config.test?.coverage?.watermarks ?? null
        };
      }
    } catch {
      continue;
    }
  }
  return null;
};
const RESOLVED_PACKAGES = await Promise.all(fs.readdirSync(PACKAGES_PATH, { withFileTypes: true })
  .filter(ent => ent.isDirectory())
  .map(async ent => {
    const packagePath = path.join(ent.parentPath, ent.name);
    const coverageDir = path.join(packagePath, 'coverage');
    const [testResults, coverageFull, coverageSummary, vitestConfig] = await Promise.all([
      existsOrNull(path.join(coverageDir, 'test-results.json')),
      existsOrNull(path.join(coverageDir, 'coverage-final.json')),
      existsOrNull(path.join(coverageDir, 'coverage-summary.json')),
      loadPackageCoverageConfig(packagePath)
    ]);
    return { packageName: ent.name, testResults, coverageFull, coverageSummary, vitestConfig };
  }));

const MARKER = '<!-- monorepo-test-coverage-report -->';

const EMPTY_TEST_RESULT = { total: 0, passed: 0, failed: 0, skipped: 0, todo: 0, cases: [] };
const CATEGORIES = /** @type {const} */(['lines', 'statements', 'functions', 'branches']);
/** @typedef {typeof CATEGORIES[number]} Category */

/**
 * @param {string} pkg
 * @param {Category} category
 */
function getThresholdFor(pkg, category) {
  const packageConfig = RESOLVED_PACKAGES.find(entry => entry.packageName === pkg)?.vitestConfig;
  const threshold = packageConfig?.thresholds?.[category];
  return typeof threshold === 'number' ? threshold : null;
}

/**
 * @param {string} pkg
 * @param {Category} category
 * @returns {[number, number] | null}
 */
function getWatermarksFor(pkg, category) {
  const packageConfig = RESOLVED_PACKAGES.find(entry => entry.packageName === pkg)?.vitestConfig;
  const watermarks = packageConfig?.watermarks?.[category];
  if (!Array.isArray(watermarks) || watermarks.length < 2) return null;
  const [low, high] = watermarks;
  if (typeof low !== 'number' || typeof high !== 'number') return null;
  return [low, high];
}

/**
 * @param {number} pct
 * @param {number|null} threshold
 * @param {[number, number]|null} watermarks
 * @param {boolean} testsPassed
 */
function getIcon(pct, threshold, watermarks, testsPassed) {
  const hasThreshold = threshold !== null;
  const hasWatermarks = watermarks !== null;

  if (!hasThreshold && !hasWatermarks) return '🔵';

  const lowerWatermark = hasWatermarks ? watermarks[0] : null;
  const upperWatermark = hasWatermarks ? watermarks[1] : null;
  const isBelowThreshold = hasThreshold && pct < threshold;
  const isBelowLowerWatermark = lowerWatermark !== null && pct < lowerWatermark;

  if (isBelowThreshold || isBelowLowerWatermark) return '🔴';

  if (upperWatermark !== null) {
    if (pct < upperWatermark) return '🟠';
    // return testsPassed ? '🟢' : '🟠';
    return '🟢';
  }

  // return testsPassed ? '🟢' : '🟠';
  return '🟢';
}

function parseTestResults(/** @type {string|null} */ jsonPath) {
  if (!jsonPath || !fs.existsSync(jsonPath)) return EMPTY_TEST_RESULT;
  const data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  const parsedResult = { ...EMPTY_TEST_RESULT, cases: /** @type {string[]} */([]) };

  for (const suite of data.testResults ?? []) {
    for (const test of suite.assertionResults ?? []) {
      const fullTitle = [...(test.ancestorTitles ?? []), test.title].join(' > ');
      parsedResult.total++;

      if (test.status === 'failed') {
        parsedResult.failed++;
        const msg = (test.failureMessages ?? []).join('\n').trim();
        parsedResult.cases.push(
          `- ❌ **${fullTitle}**${msg ? `\n  \`\`\`\n  ${msg.slice(0, 500)}\n  \`\`\`` : ''}`
        );
      } else if (test.status === 'todo') {
        parsedResult.todo++;
        parsedResult.cases.push(`- 📝 ${fullTitle} *(todo)*`);
      } else if (test.status === 'skipped' || test.status === 'pending') {
        parsedResult.skipped++;
        parsedResult.cases.push(`- ⏭️ ${fullTitle} *(skipped)*`);
      } else {
        parsedResult.passed++;
        parsedResult.cases.push(`- ✅ ${fullTitle}`);
      }
    }
  }

  return parsedResult;
}

function parseCoverage(/** @type {string|null} */ jsonPath) {
  if (!jsonPath || !fs.existsSync(jsonPath)) return null;
  return JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
}

// --- 3. Render Markdown ---
const packageResults = RESOLVED_PACKAGES
  .map(entry => ({
    packageName: entry.packageName,
    testResults: parseTestResults(entry.testResults),
    coverageSummary: parseCoverage(entry.coverageSummary)
  }))
  .sort((a, b) => a.packageName.localeCompare(b.packageName));

const lines = [MARKER, '## Test results summary'];

for (const pkgResult of packageResults) {
  const t = pkgResult.testResults;
  const summaryLines = [
    `✅ Passing: ${t.passed}/${t.total}`,
    `❌ Failing: ${t.failed}`,
    ...(t.skipped > 0 ? [`⏭️ Skipped: ${t.skipped}`] : []),
    ...(t.todo > 0 ? [`📝 TODO: ${t.todo}`] : []),
  ].map((line, i, arr) => (i < arr.length - 1 ? `${line}  ` : line));

  lines.push(
    `### ${pkgResult.packageName}`,
    ...summaryLines,
    '');
  if (CONFIG.detailedTestResults) {
    lines.push(
      '<details><summary>Test results</summary>',
      '',
      t.cases.length ? t.cases.join('\n') : '_No test cases recorded._',
      '',
      '</details>',
      ''
    );
  }
}

lines.push('## Coverage summary');

for (const pkgResult of packageResults) {
  const cov = pkgResult.coverageSummary;
  if (!cov) continue;

  const { total, ...fileEntries } = cov;
  const testsPassed = pkgResult.testResults.failed === 0;

  lines.push(
    `### ${pkgResult.packageName}`,
    '| Status | Category | Covered / Total (%) |',
    '| :---: | :--- | :--- |'
  );

  for (const cat of CATEGORIES) {
    const m = total[cat];
    const target = getThresholdFor(pkgResult.packageName, cat);
    const watermarks = getWatermarksFor(pkgResult.packageName, cat);
    const label = cat.charAt(0).toUpperCase() + cat.slice(1);
    const extras = [];
    if (target !== null) extras.push(`target: ${target}%`);
    if (watermarks) extras.push(`watermarks: ${watermarks[0]}-${watermarks[1]}%`);
    const targetText = extras.length > 0 ? ` (${extras.join(', ')})` : '';
    lines.push(`| ${getIcon(m.pct, target, watermarks, testsPassed)} | ${label} | ${m.covered}/${m.total} (${m.pct}%)${targetText} |`);
  }

  if (CONFIG.coveragePerFileMode === 'list') {
    lines.push(
      '',
      '<details><summary>File coverage</summary>',
      '',
      '| File | Lines | Statements | Functions | Branches |',
      '| :--- | :--- | :--- | :--- | :--- |'
    );

    for (const [absPath, m] of Object.entries(fileEntries)) {
      const relPath = path.relative(process.cwd(), absPath).replace(/\\/g, '/');

      const lineIcon = getIcon(m.lines.pct, getThresholdFor(pkgResult.packageName, 'lines'), getWatermarksFor(pkgResult.packageName, 'lines'), testsPassed);
      const stmtIcon = getIcon(m.statements.pct, getThresholdFor(pkgResult.packageName, 'statements'), getWatermarksFor(pkgResult.packageName, 'statements'), testsPassed);
      const fnIcon = getIcon(m.functions.pct, getThresholdFor(pkgResult.packageName, 'functions'), getWatermarksFor(pkgResult.packageName, 'functions'), testsPassed);
      const branchIcon = getIcon(m.branches.pct, getThresholdFor(pkgResult.packageName, 'branches'), getWatermarksFor(pkgResult.packageName, 'branches'), testsPassed);

      lines.push(
        `| \`${relPath}\` | ${lineIcon} ${m.lines.pct}% (${m.lines.covered}/${m.lines.total}) | ${stmtIcon} ${m.statements.pct}% | ${fnIcon} ${m.functions.pct}% | ${branchIcon} ${m.branches.pct}% |`
      );
    }

    lines.push('', '</details>', '');
  } else if (CONFIG.coveragePerFileMode === 'link' && process.env.MERGED_COVERAGE_ARTIFACT_PREVIEW_URL) {
    lines.push(
      '',
      `[View coverage report online](${process.env.MERGED_COVERAGE_ARTIFACT_PREVIEW_URL})`
    )
  }
}

const output = lines.join('\n');
fs.mkdirSync(OUTPUT_COVERAGE_DIR, { recursive: true });
fs.writeFileSync(OUTPUT_COMMENT_PATH, output);
