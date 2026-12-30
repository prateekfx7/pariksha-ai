import { handler, HttpError, readJson, text } from '@/lib/server/http';
import { SourceError } from '@/lib/server/fetchPublic';
import { readSource } from '@/lib/server/readSource';

export const maxDuration = 90;

export const POST = handler(async (request) => {
  const link = text((await readJson(request)).url, 'Link', 2000);
  try {
    return await readSource(link);
  } catch (err) {
    if (err instanceof SourceError) throw new HttpError(422, err.message);
    throw err;
  }
});
