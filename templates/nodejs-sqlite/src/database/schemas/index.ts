import { defineRelations } from 'drizzle-orm';

import { dummy } from './dummy.js';


export const relations = defineRelations({ dummy }, _r => ({}));
