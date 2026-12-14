import type { APIRoute } from 'astro';
import { DB } from '../../../lib/bindings';
import { discardDraft } from '../../../lib/drafts';

export const POST: APIRoute = async ({ params, redirect }) => {
  await discardDraft(DB, params.id ?? '');
  return redirect('/drafts', 303);
};
