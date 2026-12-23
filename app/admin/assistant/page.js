import { BRAND, retitle } from '@/lib/brand';
import { redirect } from 'next/navigation';

import AdminAssistantWorkspace from '@/components/AdminAssistantWorkspace';
import AdminCodeRequests from '@/components/AdminCodeRequests';
import AdminHelpIcon from '@/components/AdminHelpIcon';
import AdminShell from '@/components/AdminShell';
import { fetchCodeRequests } from '@/lib/api/adminCodeRequests';
import { isAccessError, isSessionError, requireAdminToken } from '@/lib/adminPage';

export const metadata = {
  title: retitle('Assistant|Teracom Solutions', BRAND),
};

export default async function AdminAssistantPage() {
  const token = await requireAdminToken();
  let codeRequests = null;
  let codeRequestsProblem = '';
  try {
    codeRequests = await fetchCodeRequests(token);
  } catch (err) {
    if (isSessionError(err)) redirect('/admin/login');
    codeRequestsProblem = isAccessError(err) ? 'You do not have access to Code changes.' : 'Code changes could not be loaded. Reload the page to try again.';
  }

  return (
    <AdminShell>
      <h1 className="admin-heading">
        Assistant
        <AdminHelpIcon>
          <h4>What this is</h4>
          <p>An AI assistant that runs the console for you. Ask in plain English and it looks things up or makes the change, using the same actions the pages use, signed as you -- so everything it does is in the audit log and nothing happens silently: each reply lists the actions it took.</p>
          <h4>What it can do</h4>
          <ul>
            <li>Suppliers and price lists: list them, see when each was last imported, search the catalogue.</li>
            <li>Pricing: read or set the Silver / Gold / Platinum discounts and per-supplier overrides.</li>
            <li>Scout: list tasks and the review queue, create a task, start research.</li>
            <li>Resources: list watched websites, add one, run a check now.</li>
            <li>Leads: list new enquiries, summarise them, mark one contacted.</li>
            <li>Website data: visitor numbers and top pages for a period.</li>
          </ul>
          <h4>Talk to it</h4>
          <p><strong>Speak</strong> dictates into the box. <strong>Hold a conversation</strong> goes further: it listens, sends what you said when you pause, reads the answer aloud, then listens again, so you can ask follow-up questions back and forth without touching the keyboard. It keeps going until you press <strong>End conversation</strong> or <strong>Stop</strong>. <strong>Stop</strong> also cuts off the microphone, the spoken answer or an answer still being written, and keeps your words in the box. It needs Chrome or Edge.</p>
          <h4>Attach pictures and files</h4>
          <p>Drag a picture or file onto the box, paste a screenshot into it, or press <strong>Attach</strong>, then ask your question. Pictures, PDFs, spreadsheets (.xlsx) and text files work. Text is cleaned by the privacy rules; pictures and PDFs go to the AI as they are, so do not attach anything showing customers personal details.</p>
          <h4>Chats and memory</h4>
          <p>Every chat is saved and listed on the left, newest first: open one to carry on where you left off, search them, rename them with the pencil or remove one from the list with the bin. <strong>New chat</strong> starts a fresh one. <strong>Memory</strong> holds short notes the Assistant keeps from earlier chats (things you told it to remember, how you like things done, what worked) and reads in every new chat, so it learns over time. Everyone using the console shares the same memory; add a note yourself or forget one with the bin. Passwords, keys and card numbers are never kept.</p>
          <h4>What it knows</h4>
          <p>It answers questions about any console setting from the same guide and page help you can read: for each question, the matching help is found and handed to it. If the help does not cover something, it says so rather than guessing.</p>
          <h4>What it will not do</h4>
          <p>It cannot delete anything, upload files or change AI keys; those stay as clicks on their pages. It cannot edit the website directly. To ask for a change to the website&apos;s front end, tell the chat what you want (or use <strong>Code changes</strong> below it): the request goes to OpenHands, which writes it on a copy; it is tested and arrives as a pull request, and nothing is merged or deployed without a person. It runs on the connections under AI Connections, in the order of preference set there, and says which one answered.</p>
        </AdminHelpIcon>
      </h1>
      <AdminAssistantWorkspace />
      {codeRequestsProblem ? <p className="form-error" role="alert">{codeRequestsProblem}</p> : <AdminCodeRequests initial={codeRequests} />}
    </AdminShell>
  );
}
