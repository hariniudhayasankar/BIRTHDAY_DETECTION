import React from 'react';
import { Bell, Check, ChevronRight, CircleAlert, X } from 'lucide-react';

export default function NotificationPopover({ notifications, onInvestigate, onClose }) {
  return (
    <div className="notification-popover" role="dialog" aria-label="Notifications">
      <div className="popover-heading">
        <span><Bell size={16} /> Notifications</span>
        <button className="popover-close" onClick={onClose} aria-label="Close notifications"><X size={15} /></button>
      </div>
      {notifications.length === 0 ? (
        <div className="notification-empty">No new dashboard notifications.</div>
      ) : (
        <div className="notification-list">
          {notifications.map((notification) => (
            <article className="notification-item" key={notification.id}>
              <span className="notification-alert-icon"><CircleAlert size={17} /></span>
              <div className="notification-copy">
                <strong>Investigation required</strong>
                <span>{notification.parameterLabel} · {notification.systemName}</span>
                <time>{notification.time}</time>
              </div>
              {notification.sent ? (
                <span className="notification-sent"><Check size={13} /> SMS sent</span>
              ) : (
                <button onClick={() => onInvestigate(notification)} aria-label={`Investigate ${notification.parameterLabel}`}>
                  Investigate <ChevronRight size={14} />
                </button>
              )}
            </article>
          ))}
        </div>
      )}
      <p className="notification-disclaimer">Demo notification · no production alert</p>
    </div>
  );
}
