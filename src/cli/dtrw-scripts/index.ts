#!/usr/bin/env node
import { Command } from '@commander-js/extra-typings';
import packageJson from '../../../package.json' with { type: 'json' };
import { logger } from './utils.js';
import { validateWorkspace } from '../../scripts/validate-workspace.js';
import { runInParallel } from '../../scripts/run-in-parallel.js';

logger.success(packageJson.name);

logger.debug('initialising commander');

const cli = new Command('dtrw-scripts')
    .description('dtrw scripts')
    .version(packageJson.version);

cli.command('validate-workspace')
    .description('Validate packages names against their paths')
    .alias('vw')
    .action(async () => {
        await validateWorkspace()
    });

cli.command('run-parallel')
    .description('Run scripts parallel')
    .alias('rp')
    .argument('<arg>', 'script or executable to run for each package')
    .action(async arg => {
        await runInParallel(arg)
    });

logger.debug('parsing args')
cli.parse(process.argv);
