#!/usr/bin/env node
'use strict';

/**
 * Build a .vsix without any external tooling.
 * A VSIX is just a zip with a manifest and an extension/ folder.
 */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const pkg = require(path.join(root, 'package.json'));

const outDir = path.join(root, 'dist');
const stage = path.join(outDir, '.vsix-stage');
const extDir = path.join(stage, 'extension');

fs.rmSync(stage, { recursive: true, force: true });
fs.mkdirSync(extDir, { recursive: true });

const copy = (from, to) => fs.copyFileSync(path.join(root, from), path.join(extDir, to));

copy('package.json', 'package.json');
copy('README.md', 'README.md');
copy('CHANGELOG.md', 'CHANGELOG.md');
copy('LICENSE', 'LICENSE.txt');
fs.cpSync(path.join(root, 'src'), path.join(extDir, 'src'), { recursive: true });
fs.cpSync(path.join(root, 'media'), path.join(extDir, 'media'), { recursive: true });

const xml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const manifest = `<?xml version="1.0" encoding="utf-8"?>
<PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011" xmlns:d="http://schemas.microsoft.com/developer/vsx-schema-design/2011">
  <Metadata>
    <Identity Language="en-US" Id="${xml(pkg.name)}" Version="${xml(pkg.version)}" Publisher="${xml(pkg.publisher)}" />
    <DisplayName>${xml(pkg.displayName)}</DisplayName>
    <Description xml:space="preserve">${xml(pkg.description)}</Description>
    <Tags>${xml((pkg.keywords || []).join(','))}</Tags>
    <Categories>${xml((pkg.categories || []).join(','))}</Categories>
    <GalleryFlags>Public</GalleryFlags>
    <Properties>
      <Property Id="Microsoft.VisualStudio.Code.Engine" Value="${xml(pkg.engines.vscode)}" />
      <Property Id="Microsoft.VisualStudio.Code.ExtensionName" Value="${xml(pkg.displayName)}" />
    </Properties>
  </Metadata>
  <Installation>
    <InstallationTarget Id="Microsoft.VisualStudio.Code" />
  </Installation>
  <Dependencies />
  <Assets>
    <Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true" />
    <Asset Type="Microsoft.VisualStudio.Services.Content.Details" Path="extension/README.md" Addressable="true" />
    <Asset Type="Microsoft.VisualStudio.Services.Content.Changelog" Path="extension/CHANGELOG.md" Addressable="true" />
    <Asset Type="Microsoft.VisualStudio.Services.Content.License" Path="extension/LICENSE.txt" Addressable="true" />
    <Asset Type="Microsoft.VisualStudio.Services.Icons.Default" Path="extension/media/icon.png" Addressable="true" />
  </Assets>
</PackageManifest>
`;

const contentTypes = `<?xml version="1.0" encoding="utf-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="vsixmanifest" ContentType="text/xml" />
  <Default Extension="json" ContentType="application/json" />
  <Default Extension="js" ContentType="application/javascript" />
  <Default Extension="md" ContentType="text/markdown" />
  <Default Extension="png" ContentType="image/png" />
  <Default Extension="svg" ContentType="image/svg+xml" />
  <Default Extension="txt" ContentType="text/plain" />
  <Default Extension="xml" ContentType="text/xml" />
</Types>
`;

fs.writeFileSync(path.join(stage, 'extension.vsixmanifest'), manifest);
fs.writeFileSync(path.join(stage, '[Content_Types].xml'), contentTypes);

const vsixPath = path.join(outDir, `${pkg.name}-${pkg.version}.vsix`);
fs.rmSync(vsixPath, { force: true });
execFileSync('zip', ['-r', '-X', '-q', vsixPath, '.'], { cwd: stage, stdio: 'inherit' });

console.log(`Packaged ${path.relative(root, vsixPath)} (${pkg.displayName} ${pkg.version})`);
