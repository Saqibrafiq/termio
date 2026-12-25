import { z } from 'zod';

const optionalText = z.preprocess((value) => value || undefined, z.string().trim().optional());

/**
 * Who runs this site, for the privacy page and the Impressum. Set in the deployment only: the
 * repository is public, and a postal address should not be in it.
 */
export const operatorSchema = z
  .object({
    OPERATOR_NAME: optionalText,
    OPERATOR_EMAIL: z.preprocess((value) => value || undefined, z.email().optional()),
    /** Lines separated by "|": "Example Street 1 | 91052 Erlangen | Germany". */
    OPERATOR_ADDRESS: optionalText,
  })
  .refine((values) => Boolean(values.OPERATOR_NAME) === Boolean(values.OPERATOR_EMAIL), {
    message: 'OPERATOR_NAME and OPERATOR_EMAIL must be set together',
  })
  .refine((values) => !values.OPERATOR_ADDRESS || Boolean(values.OPERATOR_NAME), {
    message: 'OPERATOR_ADDRESS also needs OPERATOR_NAME and OPERATOR_EMAIL',
  });

export type Operator = {
  name: string;
  email: string;
  /** Null until an address is set. The Impressum needs one. */
  addressLines: string[] | null;
};

/** The operator, or null while nothing is set. */
export function parseOperator(source: Record<string, string | undefined>): Operator | null {
  const result = operatorSchema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => [issue.path.join('.'), issue.message].filter(Boolean).join(': '))
      .join('\n');
    throw new Error(`Invalid operator settings:\n${problems}`);
  }
  const { OPERATOR_NAME: name, OPERATOR_EMAIL: email, OPERATOR_ADDRESS: address } = result.data;
  if (!name || !email) return null;
  const addressLines = (address ?? '')
    .split(/[|\n]/)
    .map((line) => line.trim())
    .filter(Boolean);
  return { name, email, addressLines: addressLines.length > 0 ? addressLines : null };
}
