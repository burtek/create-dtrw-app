#!/usr/bin/env node

import { existsSync, readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';


export async function validateWorkspace(cwd = process.cwd()) {
    const packages = readdirSync(resolve(cwd, './packages'), { withFileTypes: true })
        .filter(dir => dir.isDirectory())
        .filter(dir => existsSync(join(dir.parentPath, dir.name, 'package.json')));

    console.log(`Found packages: ${packages.map(f => f.name).join(', ')}`);

    const results = await Promise.all(
        packages.map(async (dir) => {
            const packageName = dir.name;
            const packageJsonPath = `./packages/${packageName}/package.json`;
            const contents = await readFile(packageJsonPath, { encoding: 'utf-8' });
            const { name: declaredPackageJsonName } = JSON.parse(contents);

            const isValid = declaredPackageJsonName === packageName;

            if (!isValid) {
                console.error(`Package name mismatch for package "packages/${packageName}": declared name in package.json is "${declaredPackageJsonName}"`);
            }

            return { packageName, declaredPackageJsonName, isValid };
        })
    );

    if (results.some(result => !result.isValid)) {
        throw new Error('validation failed')
    }
}
