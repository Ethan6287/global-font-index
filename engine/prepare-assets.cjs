#!/usr/bin/env node
/* Batch poster-to-glyph importer keyed by reference_id. */
const fs = require('node:fs');
const path = require('node:path');
const engine = require('./engine.cjs');

const args = process.argv.slice(2);
const manifestIndex = args.indexOf('--manifest');
if (manifestIndex < 0 || !args[manifestIndex + 1]) {
  console.error('Usage: node prepare-assets.cjs --manifest path/to/tasks.json [--report path]');
  process.exit(2);
}
const manifestFile = path.resolve(args[manifestIndex + 1]);
const reportIndex = args.indexOf('--report');
const reportFile = reportIndex >= 0 && args[reportIndex + 1]
  ? path.resolve(args[reportIndex + 1]) : path.join(__dirname, 'artifacts/asset-import-report.json');
const tasks = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
if (!Array.isArray(tasks)) throw Error('Manifest must be an array of asset tasks');
const report = {schemaVersion: 1, manifest: manifestFile, total: tasks.length, succeeded: 0, failed: 0, results: []};
for (const [index, task] of tasks.entries()) {
  try {
    const result = engine.prepareReferenceAsset(task);
    report.succeeded++;
    report.results.push({index, referenceId: task.reference_id, status: 'ok', result});
  } catch (error) {
    report.failed++;
    report.results.push({index, referenceId: task.reference_id || null, status: 'error', error: error.message});
  }
}
fs.mkdirSync(path.dirname(reportFile), {recursive: true});
fs.writeFileSync(reportFile, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({total: report.total, succeeded: report.succeeded, failed: report.failed, report: reportFile}));
if (report.failed) process.exitCode = 1;
