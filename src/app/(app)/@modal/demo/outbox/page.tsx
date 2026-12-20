/**
 * Closes the booking modal when the visitor moves on within the app (Change, View my
 * appointments, the main navigation). One page per app route: a catch-all at the
 * slot's root would claim routes outside this layout, such as /login, and Next requires
 * every slot page to match a real route. Add one here when an app route is added.
 */
export default function CloseModal() {
  return null;
}
