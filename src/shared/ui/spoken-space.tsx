/**
 * A space only screen readers notice. Flex and grid drop the whitespace between their items, so
 * NVDA reads "10:20" next to "Jonas Weber" as one word. Put this between texts that only the
 * layout separates. It takes no room and adds no gap.
 */
export function SpokenSpace() {
  return <span className="sr-only"> </span>;
}
