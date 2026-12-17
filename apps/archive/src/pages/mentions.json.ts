import { publicationLinks } from '../lib/entries';

export async function GET() {
  return Response.json((await publicationLinks()).mentions);
}
