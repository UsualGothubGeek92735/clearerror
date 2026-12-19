#!/usr/bin/env node
'use strict';

/** Set the version field in package.json: node scripts/set-version.js 1.2.3 */

const fs = require('fs');
const path = require('path');

const version = process.argv[2];
if (!version || !/^\d+\.\d+\.\d+([-+].*)?$/.test(version)) {
  console.error('usage: node scripts/set-version.js <semver>');
  process.exit(1);
}

const file = path.resolve(__dirname, '..', 'package.json');
const pkg = JSON.parse(fs.readFileSync(file, 'utf8'));
pkg.version = version;
fs.writeFileSync(file, `${JSON.stringify(pkg, null, 2)}\n`);
console.log(`package.json version → ${version}`);
