import { Resend } from 'resend';
import { Monitor, MonitorStatus, Team, Incident } from '@/types';

// Lazy-load Resend to avoid build-time errors when API key is not set
let resend: Resend | null = null;
function getResend(): Resend | null {
  if (!process.env.RESEND_API_KEY) return null;
  if (!resend) {
    resend = new Resend(process.env.RESEND_API_KEY);
  }
  return resend;
}

interface NotificationPayload {
  monitor: Monitor;
  team: Team;
  fromStatus: MonitorStatus;
  toStatus: MonitorStatus;
  incident?: Incident;
}

export async function sendEmailNotification(payload: NotificationPayload, userEmail: string) {
  const { monitor, fromStatus, toStatus } = payload;
  
  const isDown = toStatus === 'down';
  const subject = isDown 
    ? `🔴 ${monitor.name} is DOWN`
    : `🟢 ${monitor.name} is back UP`;
  
  const statusEmoji = {
    up: '🟢',
    down: '🔴',
    degraded: '🟡',
    unknown: '⚪',
  };

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: ${isDown ? '#fee2e2' : '#dcfce7'}; padding: 20px; border-radius: 8px; text-align: center; }
        .header h1 { margin: 0; color: ${isDown ? '#dc2626' : '#16a34a'}; font-size: 24px; }
        .details { background: #f9fafb; padding: 16px; border-radius: 8px; margin: 20px 0; }
        .details p { margin: 4px 0; }
        .footer { text-align: center; color: #9ca3af; font-size: 12px; margin-top: 20px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>${statusEmoji[toStatus]} ${monitor.name} is ${toStatus.toUpperCase()}</h1>
        </div>
        <div class="details">
          <p><strong>Monitor:</strong> ${monitor.name}</p>
          <p><strong>URL:</strong> ${monitor.url}</p>
          <p><strong>Type:</strong> ${monitor.type.toUpperCase()}</p>
          <p><strong>Previous Status:</strong> ${statusEmoji[fromStatus]} ${fromStatus}</p>
          <p><strong>Current Status:</strong> ${statusEmoji[toStatus]} ${toStatus}</p>
          <p><strong>Time:</strong> ${new Date().toISOString()}</p>
        </div>
        <p>${isDown 
          ? 'We detected an issue with your monitor. An incident has been automatically created.'
          : 'Your monitor has recovered and is now operational.'
        }</p>
        <div class="footer">
          <p>Sent by StatusPing</p>
        </div>
      </div>
    </body>
    </html>
  `;

  const resendClient = getResend();
  if (!resendClient) {
    console.warn('Email notification skipped: RESEND_API_KEY not configured');
    return { success: false, error: 'RESEND_API_KEY not configured' };
  }

  try {
    await resendClient.emails.send({
      from: 'StatusPing <alerts@statusping.dev>',
      to: userEmail,
      subject,
      html,
    });
    return { success: true };
  } catch (error) {
    console.error('Email notification failed:', error);
    return { success: false, error };
  }
}

export async function sendWebhookNotification(payload: NotificationPayload) {
  const { monitor, team, fromStatus, toStatus, incident } = payload;
  
  if (!team.notification_webhook) return { success: false, error: 'No webhook configured' };

  const webhookPayload = {
    event: toStatus === 'down' ? 'monitor.down' : 'monitor.recovered',
    timestamp: new Date().toISOString(),
    monitor: {
      id: monitor.id,
      name: monitor.name,
      url: monitor.url,
      type: monitor.type,
    },
    status: {
      previous: fromStatus,
      current: toStatus,
    },
    incident: incident ? {
      id: incident.id,
      title: incident.title,
      status: incident.status,
    } : null,
  };

  try {
    const response = await fetch(team.notification_webhook, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'StatusPing-Webhook/1.0',
      },
      body: JSON.stringify(webhookPayload),
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    
    return { success: true };
  } catch (error) {
    console.error('Webhook notification failed:', error);
    return { success: false, error };
  }
}

export async function sendSlackNotification(payload: NotificationPayload) {
  const { monitor, team, fromStatus, toStatus } = payload;
  
  if (!team.notification_slack) return { success: false, error: 'No Slack webhook configured' };

  const isDown = toStatus === 'down';
  
  const slackPayload = {
    username: 'StatusPing',
    icon_emoji: isDown ? ':red_circle:' : ':large_green_circle:',
    attachments: [
      {
        color: isDown ? '#dc2626' : '#16a34a',
        blocks: [
          {
            type: 'header',
            text: {
              type: 'plain_text',
              text: isDown ? `🔴 ${monitor.name} is DOWN` : `🟢 ${monitor.name} is back UP`,
              emoji: true,
            },
          },
          {
            type: 'section',
            fields: [
              { type: 'mrkdwn', text: `*Monitor:*\n${monitor.name}` },
              { type: 'mrkdwn', text: `*Type:*\n${monitor.type.toUpperCase()}` },
              { type: 'mrkdwn', text: `*URL:*\n${monitor.url}` },
              { type: 'mrkdwn', text: `*Status:*\n${fromStatus} → ${toStatus}` },
            ],
          },
          {
            type: 'context',
            elements: [
              {
                type: 'mrkdwn',
                text: `Detected at ${new Date().toISOString()}`,
              },
            ],
          },
        ],
      },
    ],
  };

  try {
    const response = await fetch(team.notification_slack, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(slackPayload),
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    
    return { success: true };
  } catch (error) {
    console.error('Slack notification failed:', error);
    return { success: false, error };
  }
}

export async function sendAllNotifications(
  payload: NotificationPayload,
  userEmail?: string
): Promise<{ email: boolean; webhook: boolean; slack: boolean }> {
  const results = { email: false, webhook: false, slack: false };
  
  // Send notifications in parallel
  const promises: Promise<void>[] = [];
  
  // Email notification
  if (payload.team.notification_email && userEmail) {
    promises.push(
      sendEmailNotification(payload, userEmail)
        .then(r => { results.email = r.success; })
    );
  }
  
  // Webhook notification
  if (payload.team.notification_webhook) {
    promises.push(
      sendWebhookNotification(payload)
        .then(r => { results.webhook = r.success; })
    );
  }
  
  // Slack notification
  if (payload.team.notification_slack) {
    promises.push(
      sendSlackNotification(payload)
        .then(r => { results.slack = r.success; })
    );
  }
  
  await Promise.allSettled(promises);
  
  return results;
}
