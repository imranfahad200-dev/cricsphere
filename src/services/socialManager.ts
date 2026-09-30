import {
  SocialAccountConnection,
  SocialPost,
  SocialScheduleConfig,
  SocialPostCategory,
  SocialPlatform,
  SocialPublishStatus
} from '../types/aiAgentTypes';

const SOCIAL_ACCOUNTS_KEY = 'cricsphere_ai_social_accounts';
const SOCIAL_POSTS_KEY = 'cricsphere_ai_social_posts';
const SOCIAL_SCHEDULES_KEY = 'cricsphere_ai_social_schedules';

export class SocialManager {
  public static getAccounts(): SocialAccountConnection[] {
    if (typeof window === 'undefined') return [];
    try {
      const data = localStorage.getItem(SOCIAL_ACCOUNTS_KEY);
      if (!data) {
        const initial: SocialAccountConnection[] = [
          {
            id: 'soc-fb-01',
            platform: 'facebook',
            accountName: 'United Cricket Board & Leagues',
            accountType: 'Official Facebook Page',
            connectionStatus: 'NOT_YET_IMPLEMENTED',
            permissions: ['pages_show_list', 'pages_read_engagement', 'pages_manage_posts'],
            connectedDate: '2026-03-01',
            officialAuthRequiredNotice:
              'A Facebook Page URL alone is NOT sufficient for publishing. The Admin must authorize CricSphere through the official Meta Graph OAuth 2.0 flow with a verified Meta Developer App ID.',
            oauthConfig: {
              clientIdConfigured: false,
              redirectUri: 'https://ais-dev-uy5fcluxfhcfyd54nz3lj3-699975646130.asia-east1.run.app/api/auth/facebook/callback',
              officialDocUrl: 'https://developers.facebook.com/docs/pages-api/posts'
            }
          },
          {
            id: 'soc-ig-01',
            platform: 'instagram',
            accountName: '@cricsphere.official',
            accountType: 'Instagram Professional / Business',
            connectionStatus: 'NOT_YET_IMPLEMENTED',
            permissions: ['instagram_basic', 'instagram_content_publish'],
            connectedDate: '2026-03-01',
            officialAuthRequiredNotice:
              'Instagram publishing requires an Instagram Business account connected to a verified Facebook Page, authorized through the Meta Graph API with valid Server-to-Server tokens.',
            oauthConfig: {
              clientIdConfigured: false,
              redirectUri: 'https://ais-dev-uy5fcluxfhcfyd54nz3lj3-699975646130.asia-east1.run.app/api/auth/instagram/callback',
              officialDocUrl: 'https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/content-publishing'
            }
          },
          {
            id: 'soc-x-01',
            platform: 'x',
            accountName: '@CricSphereApp',
            accountType: 'X Professional Account',
            connectionStatus: 'NOT_YET_IMPLEMENTED',
            permissions: ['tweet.read', 'tweet.write', 'users.read'],
            connectedDate: '2026-03-01',
            officialAuthRequiredNotice:
              'X integration requires an approved X Developer Portal Project with OAuth 2.0 User Context tokens. Passwords are never collected.',
            oauthConfig: {
              clientIdConfigured: false,
              redirectUri: 'https://ais-dev-uy5fcluxfhcfyd54nz3lj3-699975646130.asia-east1.run.app/api/auth/twitter/callback',
              officialDocUrl: 'https://developer.x.com/en/docs/twitter-api/tweets/manage-tweets/api-reference/post-tweets'
            }
          },
          {
            id: 'soc-yt-01',
            platform: 'youtube',
            accountName: 'CricSphere Match Highlights',
            accountType: 'YouTube Brand Channel',
            connectionStatus: 'NOT_YET_IMPLEMENTED',
            permissions: ['youtube.upload', 'youtube.readonly'],
            connectedDate: '2026-03-01',
            officialAuthRequiredNotice:
              'YouTube video/short publishing requires official Google Workspace / Cloud OAuth credentials.',
            oauthConfig: {
              clientIdConfigured: false,
              redirectUri: 'https://ais-dev-uy5fcluxfhcfyd54nz3lj3-699975646130.asia-east1.run.app/api/auth/google/callback',
              officialDocUrl: 'https://developers.google.com/youtube/v3/guides/uploading_a_video'
            }
          }
        ];
        localStorage.setItem(SOCIAL_ACCOUNTS_KEY, JSON.stringify(initial));
        return initial;
      }
      return JSON.parse(data);
    } catch {
      return [];
    }
  }

  public static getPosts(): SocialPost[] {
    if (typeof window === 'undefined') return [];
    try {
      const data = localStorage.getItem(SOCIAL_POSTS_KEY);
      if (!data) {
        const initial: SocialPost[] = [
          {
            id: 'post-soc-001',
            platform: 'facebook',
            targetAccount: 'United Cricket Board & Leagues',
            category: 'MATCH_RESULT',
            headline: '🏆 Match Result: Lahore Lions clinch thriller in the 20th Over!',
            caption:
              'What a contest at Gaddafi Academy Ground! Chasing 168 in 20 overs, Babar smashed an unbeaten 74*(42) with a towering six over mid-wicket on a No Ball delivery to seal the victory by 4 wickets. Full ball-by-ball scorecard verified on CricSphere!',
            hashtags: ['#CricSphere', '#CricketPakistan', '#MatchResult', '#GrassrootsCricket', '#LahoreCricket'],
            callToAction: 'Tap the link to view the complete ball-by-ball scorecard, wagon wheel, and player stats on CricSphere.',
            imageRecommendation: 'Split graphic showing match score summary (Lahore Lions 170/6 vs Rawalpindi Colts 167/8) with Batter of the Match photograph.',
            postingTime: 'Today at 7:00 PM PKT',
            status: 'WAITING_APPROVAL',
            approvalRequired: true,
            createdAt: new Date(Date.now() - 7200000).toISOString()
          },
          {
            id: 'post-soc-002',
            platform: 'instagram',
            targetAccount: '@cricsphere.official',
            category: 'CRICSPHERE_PROMO',
            headline: '🏏 Score Every Ball Offline with Zero Lost Data on CricSphere',
            caption:
              'No Wi-Fi at the ground? No problem. CricSphere’s Autonomous Sync Engine ensures every single legal ball, boundary, and extra is recorded with precision and syncs seamlessly when connectivity returns.',
            hashtags: ['#CricSphere', '#CricketScoring', '#NoSignalNoProblem', '#CricketTech', '#ClubCricket'],
            callToAction: 'Register your cricket club or tournament for free today at cricsphere.pk',
            imageRecommendation: 'High-contrast mobile device mockup showing CricSphere Live Scoring Console with Offline Sync status indicator.',
            postingTime: 'Tomorrow at 11:00 AM PKT',
            status: 'DRAFT',
            approvalRequired: true,
            createdAt: new Date(Date.now() - 3600000).toISOString()
          }
        ];
        localStorage.setItem(SOCIAL_POSTS_KEY, JSON.stringify(initial));
        return initial;
      }
      return JSON.parse(data);
    } catch {
      return [];
    }
  }

  public static getSchedules(): SocialScheduleConfig[] {
    if (typeof window === 'undefined') return [];
    try {
      const data = localStorage.getItem(SOCIAL_SCHEDULES_KEY);
      if (!data) {
        const initial: SocialScheduleConfig[] = [
          {
            id: 'sched-01',
            frequency: 'DAILY',
            platform: 'facebook',
            account: 'United Cricket Board & Leagues',
            postingTime: '19:00',
            contentCategory: 'DAILY_PROMO',
            enabled: true,
            trustedAutoPublish: false // Manual approval required by default
          },
          {
            id: 'sched-02',
            frequency: 'WEEKLY',
            platform: 'instagram',
            account: '@cricsphere.official',
            postingTime: '11:00',
            contentCategory: 'POINTS_TABLE_UPDATE',
            enabled: true,
            trustedAutoPublish: false
          }
        ];
        localStorage.setItem(SOCIAL_SCHEDULES_KEY, JSON.stringify(initial));
        return initial;
      }
      return JSON.parse(data);
    } catch {
      return [];
    }
  }

  public static generateContent(
    prompt: string,
    category: SocialPostCategory = 'DAILY_PROMO',
    targetPlatform: SocialPlatform = 'facebook'
  ): SocialPost {
    const isUcb = prompt.toLowerCase().includes('united cricket board') || prompt.toLowerCase().includes('ucb');
    const isPromo = prompt.toLowerCase().includes('promotion') || prompt.toLowerCase().includes('cricsphere');
    const isTournament = prompt.toLowerCase().includes('tournament');

    let headline = '';
    let caption = '';
    let hashtags: string[] = [];
    let callToAction = '';
    let imageRecommendation = '';

    if (isUcb) {
      headline = '🏏 United Cricket Board: Grassroots Excellence in Action!';
      caption =
        'Proudly driving standardized cricket governance, certified umpire programs, and grassroots club championships across the province. Track every tournament standing, player ranking, and official scorecard in real time with CricSphere.';
      hashtags = ['#UnitedCricketBoard', '#CricSphere', '#GrassrootsCricket', '#CricketDevelopment', '#ClubCricket'];
      callToAction = 'Visit the United Cricket Board portal on CricSphere to view upcoming league fixtures and standings.';
      imageRecommendation = 'United Cricket Board crest framed with high-action club cricket photography and tournament calendar badge.';
    } else if (isTournament) {
      headline = '🏆 Punjab Premier Trophy 2026: Battle for Grassroots Supremacy Begins!';
      caption =
        '16 elite clubs, 4 divisions, 1 prestigious trophy. Round 1 matches kick off this weekend under official MCC scoring laws powered by CricSphere Live Scoring.';
      hashtags = ['#PunjabPremierTrophy', '#CricSphere', '#CricketTournament', '#LiveScoring', '#CricketPakistan'];
      callToAction = 'Download match fixtures and follow live ball-by-ball scores at cricsphere.pk/tournaments.';
      imageRecommendation = 'Championship Trophy banner featuring participating club crests and opening match schedule.';
    } else {
      headline = '⚡ Real-Time Cricket Scoring & Grassroots League Management';
      caption =
        'Empowering academies, clubs, and cricket boards with professional MCC-compliant scoring, automatic NRR calculations, player career analytics, and instant public match sharing.';
      hashtags = ['#CricSphere', '#CricketTech', '#LiveCricketScore', '#GrassrootsCricket', '#CricketCoaching'];
      callToAction = 'Register your cricket club for free today and elevate your match day experience!';
      imageRecommendation = 'Modern smartphone graphic displaying the CricSphere Live Scoring Interface with ball-by-ball commentary stream.';
    }

    const newPost: SocialPost = {
      id: `post-soc-${Date.now()}`,
      platform: targetPlatform,
      targetAccount: isUcb ? 'United Cricket Board & Leagues' : '@cricsphere.official',
      category,
      headline,
      caption,
      hashtags,
      callToAction,
      imageRecommendation,
      postingTime: 'Today at 7:00 PM PKT',
      status: 'WAITING_APPROVAL',
      approvalRequired: true,
      createdAt: new Date().toISOString()
    };

    const posts = this.getPosts();
    posts.unshift(newPost);
    if (typeof window !== 'undefined') {
      localStorage.setItem(SOCIAL_POSTS_KEY, JSON.stringify(posts));
    }

    return newPost;
  }

  public static approvePost(postId: string, approverName: string): boolean {
    const posts = this.getPosts();
    const updated = posts.map((p) => {
      if (p.id === postId) {
        return {
          ...p,
          status: 'APPROVED' as SocialPublishStatus,
          approvedBy: approverName,
          approvedAt: new Date().toISOString()
        };
      }
      return p;
    });

    if (typeof window !== 'undefined') {
      localStorage.setItem(SOCIAL_POSTS_KEY, JSON.stringify(updated));
    }
    return true;
  }

  public static async publishPost(
    postId: string,
    currentUserRole: string
  ): Promise<{ success: boolean; message: string; requiresOAuthNotice?: string }> {
    const posts = this.getPosts();
    const post = posts.find((p) => p.id === postId);
    if (!post) {
      return { success: false, message: 'Post not found' };
    }

    // Strict technical rule enforcement:
    // "If the current CricSphere architecture does not technically support a requested feature,
    // DO NOT pretend that it is working. Clearly report: 'NOT YET IMPLEMENTED' then explain exactly what is required."
    const accounts = this.getAccounts();
    const account = accounts.find((a) => a.platform === post.platform);

    const requiresOAuthNotice =
      `NOT YET IMPLEMENTED: Official ${post.platform.toUpperCase()} API Publishing requires authorized OAuth 2.0 Client credentials.\n` +
      `Requirements for production publishing:\n` +
      `1. Valid Client ID and App Secret defined in environment variables.\n` +
      `2. Authorized OAuth redirect callback at /api/auth/${post.platform}/callback.\n` +
      `3. Platform app verification and permissions: ${account?.permissions.join(', ') || 'pages_manage_posts'}.\n` +
      `4. Secure server-side token storage. Passwords must NEVER be requested or stored.`;

    // Mark as failed/pending due to unconfigured official OAuth
    const updated = posts.map((p) => {
      if (p.id === postId) {
        return {
          ...p,
          status: 'WAITING_APPROVAL' as SocialPublishStatus,
          error: 'NOT YET IMPLEMENTED: Official OAuth 2.0 authorization credentials not configured in environment.'
        };
      }
      return p;
    });

    if (typeof window !== 'undefined') {
      localStorage.setItem(SOCIAL_POSTS_KEY, JSON.stringify(updated));
    }

    return {
      success: false,
      message: `NOT YET IMPLEMENTED: Official OAuth credentials for ${post.platform.toUpperCase()} are required.`,
      requiresOAuthNotice
    };
  }
}
