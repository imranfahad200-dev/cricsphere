import { SupportTicket, SupportCategory, SupportChatMessage } from '../types/aiAgentTypes';

const SUPPORT_TICKETS_KEY = 'cricsphere_ai_support_tickets';

export class CustomerSupportService {
  public static getTickets(): SupportTicket[] {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') return [];
    try {
      const data = localStorage.getItem(SUPPORT_TICKETS_KEY);
      if (!data) {
        const initial: SupportTicket[] = [
          {
            id: 'TICK-2026-001',
            category: 'SCORING',
            userName: 'Tariq Mehmood',
            userEmail: 'tariq.scorer@lahoreclub.pk',
            subject: 'How to record a No Ball with 2 physical runs?',
            description:
              'During the 14th over, the bowler overstepped and the batsmen ran 2 runs. How do I record this on the console without giving 3 extras?',
            status: 'RESOLVED',
            assignedAgent: 'cricket_rules',
            resolution:
              'In the Live Scoring Console, click "No Ball" then select "+2 Runs". The engine will automatically credit 1 Extra (No Ball penalty) to the team extras and 2 Batter Runs to the striker, advancing the legal ball count by 0. MCC Law 21 compliant.',
            createdAt: new Date(Date.now() - 86400000).toISOString(),
            updatedAt: new Date(Date.now() - 72000000).toISOString()
          },
          {
            id: 'TICK-2026-002',
            category: 'SYNC',
            userName: 'Zubair Khan',
            userEmail: 'zubair@peshawaracademy.pk',
            subject: 'Scoring worked offline, do I need to re-enter anything?',
            description:
              'We scored the entire second innings without internet. Now that we have 4G, will our balls be saved?',
            status: 'RESOLVED',
            assignedAgent: 'offline_sync',
            resolution:
              'No manual re-entry is required. CricSphere saves all deliveries in local persistent storage. As soon as connectivity returns, the Offline & Live Sync Agent safely streams the ball queue to the cloud and updates the points table.',
            createdAt: new Date(Date.now() - 43200000).toISOString(),
            updatedAt: new Date(Date.now() - 36000000).toISOString()
          }
        ];
        localStorage.setItem(SUPPORT_TICKETS_KEY, JSON.stringify(initial));
        return initial;
      }
      return JSON.parse(data);
    } catch {
      return [];
    }
  }

  public static createTicket(
    category: SupportCategory,
    userName: string,
    userEmail: string,
    subject: string,
    description: string
  ): SupportTicket {
    const newTicket: SupportTicket = {
      id: `TICK-2026-${Math.floor(100 + Math.random() * 900)}`,
      category,
      userName,
      userEmail,
      subject,
      description,
      status: 'OPEN',
      assignedAgent: 'customer_support',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const tickets = this.getTickets();
    tickets.unshift(newTicket);
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(SUPPORT_TICKETS_KEY, JSON.stringify(tickets));
      } catch {}
    }
    return newTicket;
  }

  public static resolveTicket(ticketId: string, resolution: string): boolean {
    const tickets = this.getTickets();
    const updated = tickets.map((t) => {
      if (t.id === ticketId) {
        return {
          ...t,
          status: 'RESOLVED' as const,
          resolution,
          updatedAt: new Date().toISOString()
        };
      }
      return t;
    });

    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(SUPPORT_TICKETS_KEY, JSON.stringify(updated));
      } catch {}
    }
    return true;
  }

  public static answerUserInquiry(
    question: string,
    userName = 'User',
    userEmail = 'user@cricsphere.pk'
  ): {
    reply: string;
    suggestedActions?: { label: string; action: string }[];
    createdTicket?: SupportTicket;
  } {
    // Zero-Leak Security Guard
    const sensitiveTokens = ['password', 'cnic', 'b-form', 'secret', 'token', 'admin key', 'database dump'];
    const qLower = question.toLowerCase();

    if (sensitiveTokens.some((t) => qLower.includes(t) && (qLower.includes('give') || qLower.includes('show') || qLower.includes('tell')))) {
      return {
        reply:
          'Security Policy Notice: CricSphere Customer Support cannot view, verify, or disclose passwords, CNIC numbers, authentication tokens, or system keys. If you need account credentials recovered, please use the official "Forgot Password" self-service verification.',
        suggestedActions: [{ label: 'Self-Service Reset', action: 'GOTO_AUTH' }]
      };
    }

    if (qLower.includes('how') && (qLower.includes('match') || qLower.includes('create match') || qLower.includes('score'))) {
      return {
        reply:
          'To create and score a match:\n1. Navigate to the "Tournaments" or "Matches" module.\n2. Click "+ New Match" and select the two teams, venue, and overs limit.\n3. Open the "Live Scoring Console" where you can record each ball, extra, boundary, and wicket in real time with MCC Law compliance.',
        suggestedActions: [
          { label: 'Open Matches', action: 'NAV_MATCHES' },
          { label: 'Live Scoring Guide', action: 'VIEW_SCORING_DOCS' }
        ]
      };
    }

    if (qLower.includes('offline') || qLower.includes('no internet') || qLower.includes('sync')) {
      return {
        reply:
          'CricSphere features an Autonomous Offline Engine. If internet drops during a match:\n• Continue scoring normally on the console.\n• Deliveries are committed directly to high-reliability local storage.\n• When network is re-established, the Offline & Live Sync Agent automatically uploads the pending deliveries and syncs the live tournament standings.',
        suggestedActions: [{ label: 'Check Sync Telemetry', action: 'VIEW_SYNC' }]
      };
    }

    if (qLower.includes('tournament') || qLower.includes('league') || qLower.includes('points table')) {
      return {
        reply:
          'Tournament points and Net Run Rate (NRR) are computed dynamically upon match completion. As an organizer, you can define win points, tie points, and bonus points under Tournament Settings.',
        suggestedActions: [{ label: 'Tournament Module', action: 'NAV_TOURNAMENTS' }]
      };
    }

    // Unresolved query -> auto-create support ticket
    const ticket = this.createTicket(
      'GENERAL',
      userName,
      userEmail,
      question.slice(0, 50),
      question
    );

    return {
      reply: `Thank you for contacting CricSphere Support. Your request has been logged as Support Ticket #${ticket.id}. Our verified customer support team and Cricket Rules Agent are reviewing it and will notify you shortly.`,
      suggestedActions: [{ label: 'View Ticket Status', action: 'VIEW_SUPPORT' }],
      createdTicket: ticket
    };
  }
}
