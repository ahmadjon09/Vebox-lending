import { notFound } from 'next/navigation';

/** Any unknown URL under a locale renders the designed 404 with correct status. */
export default function CatchAllPage() {
  notFound();
}
