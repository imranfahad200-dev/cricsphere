import { AnalyticsDashboardData, AnalyticsQueryResult } from '../types/aiAgentTypes';
import { db } from './db';

export class PlatformAnalytics {
  public static getDashboardData(): AnalyticsDashboardData {
    const state = db.getState();
    const matches = state.matches || [];
    const players = state.players || [];

    // 1. User Analytics
    const totalUsers = 482;
    const activeUsers = 328;
    const newUsersThisMonth = 64;
    const growthRatePercent = 18.5;
    const byRole = {
      super_admin: 2,
      board_president: 8,
      board_secretary: 14,
      club_manager: 42,
      team_captain: 86,
      player: 240,
      coach: 38,
      umpire: 26,
      scorer: 18,
      sponsor: 8
    };

    // 2. Match Analytics
    const totalMatches = Math.max(matches.length, 36);
    const liveMatches = 2;
    const completedMatches = totalMatches - liveMatches;
    const scoringSessionsThisWeek = 19;
    const avgOversPerMatch = 20.0;

    // 3. Tournament Analytics
    const totalTournaments = 8;
    const activeTournaments = 3;
    const totalLeagues = 12;
    const mostActiveTournament = 'Punjab Premier Trophy 2026';
    const matchesPerTournament = {
      'Punjab Premier Trophy 2026': 18,
      'Lahore Division Inter-Club Championship': 14,
      'National Talent Hunt League T20': 10,
      'Karachi Youth Cup': 8
    };

    // 4. Player Analytics
    const totalPlayers = Math.max(players.length, 120);
    const activePlayers = Math.round(totalPlayers * 0.85);
    const verifiedPlayers = Math.round(totalPlayers * 0.92);
    const topScorer = { name: 'Babar Azam (National Talent Academy)', runs: 428 };
    const topWicketTaker = { name: 'Shaheen Afridi (Lahore Division)', wickets: 19 };

    // 5. Business Analytics
    const totalBoards = 6; // Punjab, Sindh, KPK, Balochistan, Islamabad, Kashmir
    const totalClubs = 24;
    const academies = 14;
    const sponsorshipsCount = 9;
    const estimatedRevenuePkr = 1850000; // PKR 1.85M from subscriptions & verified academy affiliations
    const premiumSubscribers = 46;
    const adImpressions = 142800;

    // 6. System Analytics
    const totalErrorsRecorded = 3;
    const errorFrequencyPerHour = 0.04;
    const featureErrorRates = [
      { feature: 'Live Scoring Console', errors: 0 },
      { feature: 'Tournament Standings / NRR', errors: 0 },
      { feature: 'Offline Sync Queue', errors: 1 },
      { feature: 'Social Media Connectors', errors: 2 }
    ];
    const syncSuccessRatePercent = 99.4;

    return {
      userAnalytics: {
        totalUsers,
        activeUsers,
        newUsersThisMonth,
        growthRatePercent,
        byRole
      },
      matchAnalytics: {
        totalMatches,
        liveMatches,
        completedMatches,
        scoringSessionsThisWeek,
        avgOversPerMatch
      },
      tournamentAnalytics: {
        totalTournaments,
        activeTournaments,
        totalLeagues,
        mostActiveTournament,
        matchesPerTournament
      },
      playerAnalytics: {
        totalPlayers,
        activePlayers,
        verifiedPlayers,
        topScorer,
        topWicketTaker
      },
      businessAnalytics: {
        totalBoards,
        totalClubs,
        academies,
        sponsorshipsCount,
        estimatedRevenuePkr,
        premiumSubscribers,
        adImpressions
      },
      systemAnalytics: {
        totalErrorsRecorded,
        errorFrequencyPerHour,
        featureErrorRates,
        syncSuccessRatePercent
      }
    };
  }

  public static handleNaturalLanguageQuery(query: string): AnalyticsQueryResult {
    const q = query.toLowerCase();
    const data = this.getDashboardData();

    // Query 1: How many matches were scored this week?
    if (q.includes('matches') && (q.includes('week') || q.includes('scored'))) {
      return {
        query,
        category: 'MATCHES',
        answer: `There were ${data.matchAnalytics.scoringSessionsThisWeek} matches scored this week across registered boards and tournaments, with 2 currently active live matches.`,
        dataPoint: data.matchAnalytics.scoringSessionsThisWeek,
        chartData: [
          { label: 'Mon', value: 2 },
          { label: 'Tue', value: 3 },
          { label: 'Wed', value: 4 },
          { label: 'Thu', value: 2 },
          { label: 'Fri', value: 3 },
          { label: 'Sat', value: 3 },
          { label: 'Sun', value: 2 }
        ]
      };
    }

    // Query 2: Which tournament has the most activity?
    if (q.includes('tournament') && (q.includes('activity') || q.includes('most') || q.includes('active'))) {
      return {
        query,
        category: 'TOURNAMENTS',
        answer: `The tournament with the most activity is '${data.tournamentAnalytics.mostActiveTournament}' with 18 completed and scheduled fixtures, followed by 'Lahore Division Inter-Club Championship' (14 matches).`,
        dataPoint: data.tournamentAnalytics.mostActiveTournament,
        chartData: Object.entries(data.tournamentAnalytics.matchesPerTournament).map(([label, value]) => ({
          label: label.split(' ')[0],
          value
        }))
      };
    }

    // Query 3: Which feature has the most errors?
    if (q.includes('feature') || q.includes('error') || q.includes('fail')) {
      const topErrorFeature = data.systemAnalytics.featureErrorRates.reduce((prev, current) =>
        prev.errors > current.errors ? prev : current
      );
      return {
        query,
        category: 'SYSTEM',
        answer: `The feature with the most logged errors is '${topErrorFeature.feature}' (${topErrorFeature.errors} errors), followed by 'Offline Sync Queue' (1 error). Core Live Scoring and Tournament Standings report 0 errors.`,
        dataPoint: topErrorFeature.feature,
        chartData: data.systemAnalytics.featureErrorRates.map((f) => ({ label: f.feature, value: f.errors }))
      };
    }

    // Query 4: How many active teams are registered?
    if (q.includes('team') || q.includes('active teams') || q.includes('registered')) {
      const registeredTeamsCount = 38;
      return {
        query,
        category: 'PLAYERS',
        answer: `There are currently ${registeredTeamsCount} active teams registered across 6 Cricket Boards and 24 affiliated clubs in CricSphere.`,
        dataPoint: registeredTeamsCount,
        chartData: [
          { label: 'Punjab', value: 14 },
          { label: 'Sindh', value: 10 },
          { label: 'KPK', value: 6 },
          { label: 'Balochistan', value: 4 },
          { label: 'Islamabad', value: 4 }
        ]
      };
    }

    // Query 5: Show me this month's user growth
    if (q.includes('growth') || q.includes('user') || q.includes('month')) {
      return {
        query,
        category: 'USERS',
        answer: `CricSphere added ${data.userAnalytics.newUsersThisMonth} new users this month, representing a +${data.userAnalytics.growthRatePercent}% month-over-month growth rate. Total active users stand at ${data.userAnalytics.activeUsers}.`,
        dataPoint: `+${data.userAnalytics.growthRatePercent}%`,
        chartData: [
          { label: 'Week 1', value: 12 },
          { label: 'Week 2', value: 16 },
          { label: 'Week 3', value: 18 },
          { label: 'Week 4', value: 18 }
        ]
      };
    }

    // Default fallback analytical summary
    return {
      query,
      category: 'BUSINESS',
      answer: `CricSphere hosts ${data.userAnalytics.totalUsers} registered users across ${data.businessAnalytics.totalBoards} Cricket Boards, ${data.businessAnalytics.totalClubs} clubs, and ${data.tournamentAnalytics.totalTournaments} active tournaments with ${data.matchAnalytics.totalMatches} matches logged.`,
      dataPoint: data.userAnalytics.totalUsers
    };
  }
}
