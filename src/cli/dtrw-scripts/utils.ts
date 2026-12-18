#!/usr/bin/env node
import { logger as rootLogger } from '../../utils/log.js';

export const logger = rootLogger.extend('dtrw-scripts');
