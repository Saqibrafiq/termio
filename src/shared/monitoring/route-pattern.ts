/** Parents whose next path segment names one doctor or appointment. */
const DYNAMIC_CHILDREN: Record<string, string> = {
  doctors: '[slug]',
  book: '[slug]',
  appointments: '[id]',
};

/** The route behind a pathname: "/doctors/lena-hoffmann" becomes "/doctors/[slug]". */
export function toRoutePattern(pathname: string): string {
  const [parent = '', child, ...rest] = pathname.split('/').filter(Boolean);
  const placeholder = DYNAMIC_CHILDREN[parent];
  const pattern = placeholder && child ? [parent, placeholder, ...rest] : [parent, child, ...rest];
  return `/${pattern.filter(Boolean).join('/')}`;
}
