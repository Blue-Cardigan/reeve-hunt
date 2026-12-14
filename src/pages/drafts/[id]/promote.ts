import type { APIRoute } from 'astro';
import { DB } from '../../../lib/bindings';
import { getDraft, promoteDraft, isStale } from '../../../lib/drafts';
import { getEntry } from '../../../lib/content';

export const POST: APIRoute = async ({ params, request, locals, redirect }) => {
  const draft = await getDraft(DB, params.id ?? '');
  if (!draft || draft.status !== 'draft') return redirect('/drafts', 303);

  // Staleness is warned, not forbidden — but the overwrite must be explicit.
  const current = await getEntry(DB, draft.collection, draft.slug).catch(() => null);
  if (isStale(draft, current?.updatedAt)) {
    const form = await request.formData();
    if (form.get('confirm_overwrite') !== '1') {
      return redirect(`/drafts/${draft.id}?error=stale`, 303);
    }
  }

  try {
    await promoteDraft(DB, draft, locals.user!.email);
  } catch {
    return redirect(`/drafts/${draft.id}?error=validation`, 303);
  }
  return redirect(`/${draft.collection}/${draft.slug}`, 303);
};
