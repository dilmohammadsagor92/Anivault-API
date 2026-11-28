import app from '../src/server';
export default app;
// Give slow upstream enrichments the full Hobby-plan function budget;
// mapper.ts bounds each enrichment well below this so /info stays fast.
export const maxDuration = 60;
