import React from 'react';
import { CheckCircle2, ChevronRight, CircleAlert, LoaderCircle, Mail, MessageSquareText, X } from 'lucide-react';

export default function InvestigationDialog({
  notification,
  smsStatus,
  sending,
  sendResult,
  journey,
  journeyStep,
  onNextEvent,
  onSend,
  onClose,
}) {
  const configured = smsStatus?.configured === true;
  const isSent = Boolean(sendResult?.success);
  const currentEvent = journey[journeyStep];
  const journeyComplete = journeyStep >= journey.length;

  return (
    <div className="dialog-scrim" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && !sending && onClose()}>
      <section className="investigation-dialog" role="dialog" aria-modal="true" aria-labelledby="investigation-title">
        <header className="dialog-header">
          <div className="dialog-title-icon"><MessageSquareText size={19} /></div>
          <button className="dialog-close" onClick={onClose} disabled={sending} aria-label="Close investigation"><X size={19} /></button>
        </header>
        <span className="dialog-eyebrow">LIFE JOURNEY INVESTIGATION · EVENT {String(Math.min(journeyStep + 1, journey.length)).padStart(2, '0')} / {String(journey.length).padStart(2, '0')}</span>
        <h2 id="investigation-title">{journeyComplete ? 'Investigation complete' : 'Investigation required'}</h2>
        <p className="dialog-description">
          {journeyComplete
            ? 'All five story events have been reviewed in order. Send one project investigation notification by SMS.'
            : `${notification.parameterLabel} was selected. Review each life journey event in sequence. This is a birthday demo, not a real security incident.`}
        </p>

        <div className="journey-progress" aria-label={`${journeyStep} of ${journey.length} events reviewed`}>
          {journey.map((event, index) => (
            <span className={index < journeyStep ? 'complete' : index === journeyStep && !journeyComplete ? 'current' : ''} key={event.id} />
          ))}
        </div>

        {!journeyComplete && currentEvent && (
          <article className="journey-event-card">
            <div className="journey-event-top"><span>EVENT {String(journeyStep + 1).padStart(2, '0')}</span><span className="demo-tag">DEMO</span></div>
            <h3>{currentEvent.title}</h3>
            <p>{currentEvent.description}</p>
            {journeyStep > 0 && <span className="journey-order-note">Previous events reviewed · continue in sequence</span>}
          </article>
        )}

        {journeyComplete && (
          <>
            <div className="investigation-summary">
              <CircleAlert size={17} />
              <div><strong>{journey.length} events reviewed in sequence</strong><span>Project investigation notification · {notification.time}</span></div>
              <span className="demo-tag">DEMO</span>
            </div>
            <div className="sms-channel">
              <div className="sms-channel-icon"><Mail size={17} /><span><MessageSquareText size={13} /></span></div>
              <div className="sms-channel-copy">
                <strong>Single SMS · Twilio trial</strong>
                <span>{smsStatus?.recipientLast4 ? `Trial destination ending •••• ${smsStatus.recipientLast4}` : 'Recipient configured in .env.local'}</span>
              </div>
              <span className={`setup-state ${configured ? 'ready' : 'missing'}`}>{configured ? 'READY' : 'SETUP NEEDED'}</span>
            </div>
          </>
        )}

        {journeyComplete && !configured && (
          <div className="configuration-note">
            <strong>Twilio trial setup required</strong>
            <span>{smsStatus?.message ?? 'Add valid Twilio credentials and BIRTHDAY_TO_NUMBER1 to .env.local, then restart the app.'}</span>
          </div>
        )}
        {sendResult?.error && (
          <div className="send-result error" role="alert">
            {sendResult.code && <strong className="twilio-error-code">Twilio error {sendResult.code}</strong>}
            <span>{sendResult.error}</span>
            {sendResult.moreInfo && <a href={sendResult.moreInfo} target="_blank" rel="noreferrer">Twilio details</a>}
            <a href="https://console.twilio.com/us1/monitor/logs/sms" target="_blank" rel="noreferrer">Open Messaging Logs</a>
          </div>
        )}
        {sendResult?.success && (
          <div className="send-result success" role="status">
            <CheckCircle2 size={17} /><span>SMS sent through Twilio trial{sendResult.messageSid ? ` · ${sendResult.messageSid}` : ''}</span>
          </div>
        )}

        <div className="dialog-actions">
          <button className="dialog-cancel" onClick={onClose} disabled={sending}>{isSent ? 'Done' : 'Cancel'}</button>
          {!journeyComplete && (
            <button className="send-sms-button" onClick={onNextEvent}>
              {journeyStep === journey.length - 1 ? 'Complete investigation' : 'Investigate next event'}
              <ChevronRight size={16} />
            </button>
          )}
          {journeyComplete && !isSent && (
            <button className="send-sms-button" onClick={onSend} disabled={sending || !configured}>
              {sending ? <LoaderCircle className="spinner" size={16} /> : <MessageSquareText size={16} />}
              {sending ? 'Sending SMS…' : sendResult?.error ? 'Retry SMS' : 'Send single SMS'}
            </button>
          )}
        </div>
        <p className="dialog-footnote">
          {!journeyComplete
            ? 'Review all five events in order. No message is sent until the final confirmation.'
            : 'One short SMS is sent only after confirmation. The full story remains in this dashboard. Trial recipients must be verified.'}
        </p>
      </section>
    </div>
  );
}
