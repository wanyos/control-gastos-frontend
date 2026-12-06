// The name of a balance check, shared by the import report (feature 14) and the screen
// of what needs your attention (feature 43). It moved here from `features/import/details.ts`
// untouched: `needs-attention` may not import from `import` (that dependency only goes
// one way). `details.ts` re-exports it, so nothing that imported it from there changed.

/** The check is open text: an unknown one gets a generic name and no explanation. */
export function checkLabel(check: string): { name: string; explanation: string | null } {
  switch (check) {
    case 'per-line':
      return {
        name: 'Line-by-line check',
        explanation: "A line's amount doesn't match how the running balance changed.",
      }
    case 'statement-balance':
      return {
        name: 'Statement balance check',
        explanation:
          "The balance at the top of the file doesn't match the saved opening balance plus the movements after it.",
      }
    default:
      return { name: 'Balance check', explanation: null }
  }
}
