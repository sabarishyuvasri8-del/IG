// Shared class-string utility. Kept in its own module so component modules
// (e.g. SeverityBadge) don't import ui.tsx and create a circular chunk graph.
export const cn = (...classes: Array<string | false | null | undefined>) =>
  classes.filter(Boolean).join(' ');
