'use client';

import { useEffect, useRef, useState } from 'react';
import { MessageCircle, Mic, MicOff, Paperclip, Square, Volume2, VolumeX } from 'lucide-react';

import AdminAssistantAvatar from './AdminAssistantAvatar';
import AdminAttachmentBar, { AttachmentChips } from './AdminAttachmentBar';
import { ACCEPT, forSend } from '@/lib/attachments';
import { nextState } from '@/lib/assistantVoice';
import { LISTEN_DELAY_MS, conversationNotice, conversationStep } from '@/lib/assistantConversation';
import { PAUSE_BEFORE_SEND_MS, endsDictation, joinSpeech } from '@/lib/dictation';
import { speakReply, speechControl } from '@/lib/voicePlayer';
import { useAttachments } from '@/lib/useAttachments';
import ChatCodeRequestCard from '@/components/ChatCodeRequestCard';
import ChatMarkdown from '@/components/ChatMarkdown';

// Chat with the console. Each turn sends the whole conversation and the
// backend saves it under its chat id (the list on the left), shows the reply, and lists any actions the
// assistant took so nothing happens silently. Voice is the browser's own
// Web Speech API (Chrome and Edge): the mic button dictates into the box
// and, by default, sends after a few seconds of quiet (untick that to keep
// the microphone open until Done and send yourself); Read replies aloud
// speaks each answer. Hold a conversation turns both on and keeps going: it
// listens, sends when you pause, speaks the reply, then listens again, and
// stops only when you press End conversation or Stop (Robert, 2026-10-17).
// Stop cuts off the microphone, the spoken reply and an answer still being
// written, and puts your words back in the box. Nothing spoken leaves the
// browser except as the text sent.
const SUGGESTIONS = [
  'How does a supplier price list become a price in the store?',
  'Which suppliers have never had a price list imported?',
  'Set the Gold tier to 12% on cost.',
  'Create a weekly Scout task: what are competitors charging for Hikvision 8MP turret cameras in Australia?',
  'Show me the new leads and summarise what each one wants.',
  'How did the website do in the last 7 days compared with the week before?',
  'Write a master prompt to add a stock level column to the Store catalogue.',
  'Change the wording of the main heading on the home page (a front-end change OpenHands will write).',
  'Which AI model are you running on, and what do you remember?',
];

const STATE_LABEL = { idle: 'Ready', listening: 'Listening…', thinking: 'Thinking…', speaking: 'Speaking…' };

function recognitionClass() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

// Something to cancel speech with, or undefined where the browser cannot
// speak: it stops the cloud voice as well as the browser's own.
function synth() {
  return speechControl();
}

// chatId and initialMessages: the saved chat this continues (components/AdminAssistantWorkspace.js);
// onSaved(id, title) when the backend has saved a turn; onNewChat when New chat is pressed here;
// onLeft when an answer has arrived for a chat no longer on the screen; leaving while another chat is being opened.
export default function AdminAssistantChat({ chatId = null, initialMessages = [], onSaved, onNewChat, onLeft, leaving = false, compact = false }) {
  const [messages, setMessages] = useState(initialMessages);
  // The chat on the screen and its number. New chat starts another one, so a late answer still knows its own.
  const threadRef = useRef({ id: chatId });
  const leftRef = useRef(false);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [avatarState, setAvatarState] = useState('idle');
  const [listening, setListening] = useState(false);
  const [autoSend, setAutoSend] = useState(true);
  const [readAloud, setReadAloud] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [synthSupported, setSynthSupported] = useState(false);
  const [copied, setCopied] = useState(null);
  const [conversation, setConversation] = useState(false);
  const [notice, setNotice] = useState('');
  const attach = useAttachments({ onError: setError });
  const fileInputRef = useRef(null);
  const endRef = useRef(null);
  const recognitionRef = useRef(null);
  // The recogniser's callbacks outlive a render, so they read the latest
  // send() and settings through refs rather than stale closures.
  const sendRef = useRef(null);
  const autoSendRef = useRef(autoSend);
  const readAloudRef = useRef(readAloud);
  // Set when Stop (or New conversation) ends dictation, so a held-open
  // microphone does not start listening again.
  const stopRequestedRef = useRef(false);
  // Whether the open microphone stays open until Done (Send when I stop talking was off).
  const holdOpenRef = useRef(false);
  // Hold a conversation: whether it is on (callbacks outlive a render, so they
  // read it here), what Read replies aloud was set to before it began, and the
  // timer that reopens the microphone after a reply has been spoken.
  const conversationRef = useRef(false);
  const readAloudBeforeRef = useRef(false);
  const listenRef = useRef(null);
  const listenTimerRef = useRef(null);
  // The quiet after the last word that counts as a pause, and the request
  // to the assistant that Stop can call off.
  const pauseTimerRef = useRef(null);
  const abortRef = useRef(null);

  // Stop the microphone and drop what it was still catching. Its handlers are detached first, because
  // the browser hands over the last words after stop() and they would be sent.
  function dropMicrophone() {
    stopRequestedRef.current = true;
    clearTimeout(pauseTimerRef.current);
    const recognition = recognitionRef.current;
    if (!recognition) return;
    recognition.onresult = null;
    recognition.onerror = null;
    recognition.onend = null;
    recognition.stop();
    recognitionRef.current = null;
    setListening(false);
  }

  useEffect(() => {
    leftRef.current = false;
    setSpeechSupported(Boolean(recognitionClass()));
    setSynthSupported(Boolean(synth()));
    return () => {
      conversationRef.current = false;
      clearTimeout(listenTimerRef.current);
      dropMicrophone();
      // An answer still being written is not called off: the backend finishes and saves it either way.
      leftRef.current = true;
      synth()?.cancel();
    };
  }, []);

  useEffect(() => {
    autoSendRef.current = autoSend;
  }, [autoSend]);

  useEffect(() => {
    readAloudRef.current = readAloud;
    if (!readAloud) {
      synth()?.cancel();
      setAvatarState((current) => (current === 'speaking' ? 'idle' : current));
    }
  }, [readAloud]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, busy]);

  function dispatch(event) {
    setAvatarState((current) => nextState(current, event));
  }

  function speak(reply) {
    speakReply(reply, null, {
      onStart: () => setAvatarState('speaking'),
      onEnd: () => {
        dispatch('speak_end');
        if (conversationRef.current) listenSoon();
      },
      onError: (event) => {
        dispatch('error');
        if (conversationRef.current && event?.error !== 'canceled' && event?.error !== 'interrupted') listenSoon();
      },
    });
  }

  // Keep the number of the chat an answer was saved under. False when that chat is no longer on the screen.
  function keepNumber(thread, data, late = false) {
    if (leftRef.current || threadRef.current !== thread) {
      onLeft?.();
      return false;
    }
    if (data.chat_id && !(late && thread.id)) {
      thread.id = data.chat_id;
      onSaved?.(data.chat_id, data.chat_title);
    }
    return true;
  }

  async function send(text) {
    const typed = (text ?? draft).trim();
    const files = attach.items;
    if ((!typed && files.length === 0) || busy) return;
    // The box was sent by hand while the microphone was open: its words have gone, so the pause must not send them again.
    if (text === undefined && !holdOpenRef.current) dropMicrophone();
    const content = typed || 'See the attached file.';
    synth()?.cancel();
    const history = [...messages, { role: 'user', content, attachments: files }];
    setMessages(history);
    setDraft('');
    attach.clear();
    setBusy(true);
    setError('');
    setNotice('');
    dispatch('send');
    const controller = new AbortController();
    abortRef.current = controller;
    const thread = threadRef.current;
    const ask = async () => {
      const response = await fetch('/api/admin/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: forSend(history.slice(-24)),
          voice: conversationRef.current,
          chat_id: thread.id,
          page: typeof window === 'undefined' ? undefined : window.location.pathname.slice(0, 300),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'The assistant did not answer.');
      return data;
    };
    const answer = ask();
    try {
      const stopped = new Promise((_, reject) => { controller.signal.addEventListener('abort', () => reject(new Error('Stopped.'))); });
      const data = await Promise.race([answer, stopped]);
      if (!keepNumber(thread, data)) return;
      setMessages([...history, { role: 'assistant', content: data.reply, actions: data.actions || [], artifacts: data.artifacts || [], model: data.model, steps: data.steps || [] }]);
      const wantSpeech = readAloudRef.current && Boolean(data.reply);
      dispatch({ type: 'reply', speak: wantSpeech });
      if (wantSpeech) speak(data.reply);
      else if (conversationRef.current) listenSoon();
    } catch (err) {
      if (controller.signal.aborted) {
        // Stop was pressed: the words go back in the box to be corrected. The backend still
        // finishes and saves the chat, so its number is kept when it comes.
        answer.then((data) => keepNumber(thread, data, true)).catch(() => {});
        setMessages(messages);
        setDraft(typed);
        attach.restore(files);
        setNotice('Stopped. If a change was already under way it may still have gone through: check the Audit log under Activity.');
        dispatch('error');
        return;
      }
      if (leftRef.current) {
        onLeft?.();
        return;
      }
      setError(err.message);
      setMessages(history);
      dispatch('error');
      if (conversationRef.current) listenSoon();
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setBusy(false);
    }
  }
  sendRef.current = send;
  listenRef.current = startListening;

  // Speak dictates into the box. With "Send when I stop talking" ticked,
  // the words are sent after a few seconds of quiet (PAUSE_BEFORE_SEND_MS), so
  // a breath or a think does not cut you off. Unticked, the microphone stays
  // open (Chrome ends a session after a long silence, so a new one starts
  // straight away) until Done is pressed, and the words wait in the box to be
  // read, changed and sent (Robert, 2026-10-04).
  function toggleListening() {
    if (listening) {
      stopRequestedRef.current = true;
      recognitionRef.current?.stop();
      return;
    }
    startListening();
  }

  function startListening() {
    const Recognition = recognitionClass();
    if (!Recognition || recognitionRef.current) return;
    synth()?.cancel();
    stopRequestedRef.current = false;
    const holdOpen = !autoSendRef.current && !conversationRef.current;
    holdOpenRef.current = holdOpen;
    const typed = conversationRef.current ? '' : draft;
    let finalText = '';

    const listen = () => {
      const recognition = new Recognition();
      recognition.lang = 'en-AU';
      recognition.interimResults = true;
      recognition.continuous = true;
      recognition.maxAlternatives = 1;
      recognition.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const piece = event.results[i][0].transcript;
          if (event.results[i].isFinal) finalText = joinSpeech(finalText, piece);
          else interim += piece;
        }
        setDraft(joinSpeech(typed, finalText, interim));
        if (!holdOpen) {
          clearTimeout(pauseTimerRef.current);
          pauseTimerRef.current = setTimeout(() => recognition.stop(), PAUSE_BEFORE_SEND_MS);
        }
      };
      recognition.onerror = (event) => {
        if (endsDictation(event.error)) {
          stopRequestedRef.current = true;
          setError(`Voice input stopped: ${event.error}.`);
        }
      };
      recognition.onend = () => {
        clearTimeout(pauseTimerRef.current);
        if (holdOpen && !stopRequestedRef.current) {
          try {
            listen();
            return;
          } catch {
            // The browser would not start again; finish as if Done was pressed.
          }
        }
        recognitionRef.current = null;
        setListening(false);
        dispatch('listen_end');
        const spoken = joinSpeech(typed, finalText);
        if (conversationRef.current) {
          afterListening(spoken, Boolean(finalText));
          return;
        }
        setDraft(spoken);
        if (finalText && !holdOpen && autoSendRef.current) sendRef.current?.(spoken);
      };
      recognitionRef.current = recognition;
      recognition.start();
    };

    setError('');
    setListening(true);
    dispatch('listen_start');
    listen();
  }

  function onKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      send();
    }
  }

  // A reply (a master prompt, say) goes to the clipboard in one click.
  function copyReply(text, index) {
    navigator.clipboard?.writeText(text)
      .then(() => {
        setCopied(index);
        setTimeout(() => setCopied(null), 1500);
      })
      .catch(() => setError('Copy did not work here. Select the text and copy it instead.'));
  }

  // Open the microphone again a moment after a reply has been spoken.
  function listenSoon() {
    clearTimeout(listenTimerRef.current);
    listenTimerRef.current = setTimeout(() => {
      if (conversationRef.current) listenRef.current?.();
    }, LISTEN_DELAY_MS);
  }

  // A listening round has ended in a conversation: send what was said, or
  // listen again. Only the person ends a conversation.
  function afterListening(spoken, heard) {
    if (stopRequestedRef.current) {
      endConversation('mic');
      return;
    }
    const step = conversationStep({ heard, spoken });
    if (step.action === 'send') sendRef.current?.(spoken);
    else listenSoon();
  }

  function startConversation() {
    if (!speechSupported || !synthSupported || busy) return;
    readAloudBeforeRef.current = readAloudRef.current;
    readAloudRef.current = true;
    setReadAloud(true);
    autoSendRef.current = true;
    setAutoSend(true);
    conversationRef.current = true;
    setConversation(true);
    setNotice('');
    setDraft('');
    startListening();
  }

  // Finish the conversation. The microphone's handlers are detached first, so
  // words caught in the last moment are dropped rather than sent.
  function endConversation(reason = 'stopped') {
    if (!conversationRef.current) return;
    conversationRef.current = false;
    clearTimeout(listenTimerRef.current);
    dropMicrophone();
    synth()?.cancel();
    readAloudRef.current = readAloudBeforeRef.current;
    setReadAloud(readAloudBeforeRef.current);
    setConversation(false);
    setNotice(conversationNotice(reason));
    setAvatarState('idle');
  }

  // Another chat has been picked and is loading: stop listening now, not when it opens.
  useEffect(() => {
    if (!leaving) return;
    endConversation('stopped');
    dropMicrophone();
    setAvatarState((current) => (current === 'listening' ? 'idle' : current));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaving]);

  // Stop: cuts off everything at once, the conversation, the microphone, the
  // spoken reply and an answer still being written. The words already caught
  // stay in the box so they can be corrected and sent by hand (Robert, 2026-10-17).
  function stopAll() {
    clearTimeout(listenTimerRef.current);
    endConversation('stopped');
    dropMicrophone();
    synth()?.cancel();
    abortRef.current?.abort();
    setAvatarState('idle');
  }

  function reset() {
    endConversation('stopped');
    setNotice('');
    synth()?.cancel();
    dropMicrophone();
    setMessages([]);
    attach.clear();
    setError('');
    setAvatarState('idle');
    threadRef.current = { id: null };
    onNewChat?.();
  }

  const stoppable = listening || busy || conversation || avatarState === 'speaking';

  return (
    <div className={`admin-assistant${attach.dragging ? ' is-dragging' : ''}${compact ? ' is-compact' : ''}`} {...attach.dropProps}>
      {attach.dragging && <div className="admin-assistant-drop">Drop pictures or files here to attach them</div>}
      <div className="admin-assistant-log" aria-live="polite">
        <div className="admin-assistant-head">
          <AdminAssistantAvatar state={avatarState} size={44} />
          <div>
            <strong>Console assistant</strong>
            <span className="admin-muted"> · {STATE_LABEL[avatarState] || 'Ready'}</span>
          </div>
        </div>
        {messages.length === 0 && (
          <div className="admin-assistant-empty">
            <h2 className="admin-assistant-hello">What can I help with?</h2>
            <p className="admin-muted">Ask about the console and the website, make a change, or get a master prompt written. Type below, or press Speak.</p>
            <div className="admin-actions">
              {SUGGESTIONS.slice(0, 4).map((s) => (
                <button key={s} type="button" className="btn btn-secondary btn-sm" onClick={() => send(s)} disabled={busy}>{s}</button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`admin-assistant-msg ${m.role}`}>
            {m.role === 'assistant' && <AdminAssistantAvatar state="idle" size={26} />}
            <div className="admin-assistant-bubble">
              <AttachmentChips attachments={m.attachments} />
              {m.keptFiles && m.keptFiles.length > 0 ? (
                <p className="admin-muted admin-assistant-saved-files">
                  Attached:{' '}
                  {m.keptFiles.map((f, j) => (
                    <span key={f.id}>
                      {j ? ', ' : ''}
                      <a className="admin-link" href={`/api/admin/assistant/chats/${threadRef.current.id}/files/${f.id}`}>{f.name}</a>
                    </span>
                  ))}
                </p>
              ) : m.savedFiles && m.savedFiles.length > 0 && <p className="admin-muted admin-assistant-saved-files">Attached: {m.savedFiles.join(', ')}</p>}
              {m.role === 'assistant'
                ? <ChatMarkdown text={m.content} />
                : m.content.split(String.fromCharCode(10)).map((line, j) => <p key={j}>{line || ' '}</p>)}
              {(m.artifacts || []).map((artifact) => (
                artifact.type === 'code_request' ? <ChatCodeRequestCard key={artifact.id} id={artifact.id} title={artifact.title} /> : null
              ))}
              {m.actions && m.actions.length > 0 && (
                <ul className="admin-assistant-actions">
                  {m.actions.map((a, j) => <li key={j}>✓ {a}</li>)}
                </ul>
              )}
              {m.role === 'assistant' && m.steps && m.steps.length > 0 && (
                <details className="admin-assistant-steps">
                  <summary>What it did ({m.steps.length} step{m.steps.length === 1 ? '' : 's'})</summary>
                  <ol>
                    {m.steps.map((s, j) => (
                      <li key={j} className={s.ok === false ? 'is-failed' : undefined}>
                        <strong>{s.kind === 'provider_error' ? `${s.name} did not answer` : s.name}</strong>
                        {s.input && Object.keys(s.input).length ? <code>{JSON.stringify(s.input).slice(0, 300)}</code> : null}
                        {s.output ? <span className="admin-muted">{String(s.output).slice(0, 400)}</span> : null}
                      </li>
                    ))}
                  </ol>
                </details>
              )}
              {m.role === 'assistant' && (
                <div className="admin-assistant-meta">
                  {m.model && <span>Answered by {m.model}</span>}
                  <button type="button" className="admin-assistant-copy" onClick={() => copyReply(m.content, i)}>
                    {copied === i ? 'Copied' : 'Copy'}
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
        {busy && (
          <div className="admin-assistant-msg assistant">
            <AdminAssistantAvatar state="thinking" size={26} />
            <div className="admin-assistant-bubble admin-muted">Working…</div>
          </div>
        )}
        <div ref={endRef} />
      </div>
      {conversation && (
        <div className="admin-assistant-conversation" role="status">
          <span className="admin-assistant-conversation-dot" aria-hidden="true" />
          <span>
            Conversation on · {STATE_LABEL[avatarState] || 'Ready'} It keeps going until you press End conversation or Stop.
          </span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={stopAll}>End conversation</button>
        </div>
      )}
      {!conversation && notice && <p className="admin-muted" role="status">{notice}</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      <form className="admin-assistant-form" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <AdminAttachmentBar items={attach.items} reading={attach.reading} onRemove={attach.remove} />
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          onPaste={attach.onPaste}
          rows={2}
          placeholder={conversation
            ? 'Conversation is on: just talk, and the answer is read aloud.'
            : listening
              ? (autoSend ? 'Listening… speak now, and pause for a few seconds to send.' : 'Listening… press Done when you have finished.')
              : 'Tell the console what to do… (Enter to send, Shift+Enter for a new line)'}
          disabled={busy || conversation}
        />
        <div className="admin-actions">
          <button type="submit" className="btn btn-primary btn-sm" disabled={busy || conversation || (!draft.trim() && attach.items.length === 0)}>{busy ? 'Working…' : 'Send'}</button>
          {stoppable && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={stopAll}
              title="Stop everything: the microphone, the spoken reply and any answer being written"
            >
              <Square size={14} strokeWidth={2} aria-hidden="true" />
              {' '}Stop
            </button>
          )}
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => fileInputRef.current?.click()} disabled={busy || conversation} title="Attach pictures or files, or drag them onto this box">
            <Paperclip size={15} strokeWidth={2} aria-hidden="true" />
            {' '}Attach
          </button>
          <input ref={fileInputRef} type="file" multiple accept={ACCEPT} hidden onChange={(e) => { attach.addFiles(e.target.files); e.target.value = ''; }} />
          <button
            type="button"
            className="btn btn-secondary btn-sm admin-assistant-mic"
            onClick={toggleListening}
            disabled={busy || !speechSupported || conversation}
            aria-pressed={listening}
            title={speechSupported ? (listening ? 'Finish speaking' : 'Speak instead of typing') : 'Voice input needs Chrome or Edge'}
          >
            {listening ? <MicOff size={15} strokeWidth={2} aria-hidden="true" /> : <Mic size={15} strokeWidth={2} aria-hidden="true" />}
            {' '}{listening ? 'Done' : 'Speak'}
          </button>
          {!conversation && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={startConversation}
              disabled={busy || !speechSupported || !synthSupported}
              title={speechSupported && synthSupported ? 'Talk back and forth: it listens, answers aloud, then listens again' : 'A conversation needs Chrome or Edge'}
            >
              <MessageCircle size={15} strokeWidth={2} aria-hidden="true" />
              {' '}Hold a conversation
            </button>
          )}
          {messages.length > 0 && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={reset} disabled={busy}>New chat</button>
          )}
        </div>
        <div className="admin-assistant-voice">
          <label>
            <input type="checkbox" checked={autoSend} onChange={(e) => setAutoSend(e.target.checked)} disabled={!speechSupported || conversation} />
            Send when I stop talking
          </label>
          <label>
            <input type="checkbox" checked={readAloud} onChange={(e) => setReadAloud(e.target.checked)} disabled={!synthSupported || conversation} />
            {readAloud ? <Volume2 size={14} strokeWidth={2} aria-hidden="true" /> : <VolumeX size={14} strokeWidth={2} aria-hidden="true" />}
            {' '}Read replies aloud
          </label>
          {!speechSupported && <span>Voice input needs Chrome or Edge.</span>}
        </div>
      </form>
    </div>
  );
}
