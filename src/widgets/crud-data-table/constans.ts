export const DEFAULT_PAGE_SIZES = [10, 20, 50];

/** Upper bound of rows fetched for the pie-chart breakdown view. */
export const CHART_FETCH_LIMIT = 1000;

/**
 * Caps the table's own scroll box at the viewport (minus the page header,
 * toolbar and pagination). Admin pages already size it through their flex
 * layout; on face pages (masonry widgets) nothing does, so without the cap
 * the page scrolls instead and the sticky header / group rows can't stick.
 */
export const TABLE_SCROLL_MAX_H_CLASS =
  "max-h-[calc(100dvh-var(--header-height)-13rem)]";
