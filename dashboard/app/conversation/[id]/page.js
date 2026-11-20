import conversations from '../../../mock/conversations.json';
import ConversationClient from './ConversationClient';

// Required for `output: 'export'` — pre-renders every conversation id at build time
export function generateStaticParams() {
  return conversations.map((c) => ({ id: c.id }));
}

export default function ConversationPage({ params }) {
  return <ConversationClient id={params.id} />;
}
