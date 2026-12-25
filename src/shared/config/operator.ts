import 'server-only';
import { parseOperator } from './operator-schema';

/** Who runs this site. Read when the pages are built, so changes need a new release. */
export const operator = parseOperator(process.env);
