import { notFound } from 'next/navigation';

// Any other address on the LUNÉVA shop shows its own not-found page inside the shop's header and footer.
export default function Missing() {
  notFound();
}
