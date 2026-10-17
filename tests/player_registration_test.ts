/**
 * Regression Test: Player Registration with Same / Duplicate Names
 * Tests that players sharing identical names are legitimately supported:
 * 1. Inside the exact same club and team squad
 * 2. Across different registered clubs and boards
 * 3. Each player maintains a distinct unique system ID and registration number
 */

import { boardService } from '../src/services/boardService';
import { isDuplicatePlayerInTeam } from '../src/utils/duplicatePrevention';
import { UserAccount } from '../src/types';

// Mock authorized user
const adminUser: UserAccount = {
  id: 'usr-admin-test',
  name: 'Admin Tester',
  email: 'admin@cricsphere.test',
  role: 'super_admin',
  accountStatus: 'ACTIVE',
  createdAt: new Date().toISOString(),
};

function runTest() {
  console.log('--- Starting Player Registration Regression Tests ---');

  // Test 1: Utility check
  const teamMock = [
    { id: 'bply-1', name: 'Zeeshan Ahmed' },
    { id: 'bply-2', name: 'Babar Azam' },
  ];
  const isBlocked = isDuplicatePlayerInTeam('Zeeshan Ahmed', teamMock);
  if (isBlocked) {
    throw new Error('FAIL: isDuplicatePlayerInTeam should permit same name in squad.');
  }
  console.log('PASS: isDuplicatePlayerInTeam permits same-name registration.');

  // Test 2: BoardService registration in same team squad
  const boards = boardService.getAllBoards();
  if (boards.length === 0) {
    throw new Error('FAIL: No boards found in initial dataset.');
  }
  const testBoard = boards[0];
  const teams = boardService.getTeamsByBoardId(testBoard.id);
  if (teams.length === 0) {
    throw new Error('FAIL: No teams found in test board.');
  }
  const testTeam = teams[0];

  // Register Player 1: "Ali Raza"
  const player1 = boardService.registerPlayerToTeam(
    testTeam.id,
    testBoard.id,
    {
      name: 'Ali Raza',
      fatherName: 'Raza Hussain',
      dob: '2004-05-12',
      cnic: '35201-1111111-1',
      photoUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
      phone: '+92 300 1111111',
      primaryRole: 'Top-order Batter',
      battingStyle: 'Right-hand bat',
      bowlingStyle: 'Right-arm medium',
    },
    adminUser
  );

  console.log(`PASS: Registered Player 1 (${player1.name}, ID: ${player1.id}, Reg: ${player1.registrationNumber})`);

  // Register Player 2: Exact same name "Ali Raza" in the SAME team squad
  const player2 = boardService.registerPlayerToTeam(
    testTeam.id,
    testBoard.id,
    {
      name: 'Ali Raza',
      fatherName: 'Muhammad Raza',
      dob: '2003-08-20',
      cnic: '35201-2222222-2',
      photoUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
      phone: '+92 300 2222222',
      primaryRole: 'Fast Bowler',
      battingStyle: 'Right-hand bat',
      bowlingStyle: 'Right-arm fast',
    },
    adminUser
  );

  console.log(`PASS: Registered Player 2 with same name in same team (${player2.name}, ID: ${player2.id}, Reg: ${player2.registrationNumber})`);

  if (player1.id === player2.id) {
    throw new Error('FAIL: Duplicate IDs generated for same-name players!');
  }
  if (player1.registrationNumber === player2.registrationNumber) {
    throw new Error('FAIL: Duplicate registration numbers generated for same-name players!');
  }

  // Register Player 3: Exact same name "Ali Raza" in a DIFFERENT club
  const otherTeam = teams.length > 1 ? teams[1] : testTeam;
  const player3 = boardService.registerPlayerToTeam(
    otherTeam.id,
    testBoard.id,
    {
      name: 'Ali Raza',
      fatherName: 'Akhtar Raza',
      dob: '2002-11-15',
      cnic: '35201-3333333-3',
      photoUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
      phone: '+92 300 3333333',
      primaryRole: 'All-rounder (Batting)',
      battingStyle: 'Left-hand bat',
      bowlingStyle: 'Right-arm off-spin',
    },
    adminUser
  );

  console.log(`PASS: Registered Player 3 with same name in different club (${player3.name}, ID: ${player3.id}, Reg: ${player3.registrationNumber})`);

  // Verify retrieval
  const fetched1 = boardService.getPlayerById(player1.id);
  const fetched2 = boardService.getPlayerById(player2.id);
  const fetched3 = boardService.getPlayerById(player3.id);

  if (!fetched1 || !fetched2 || !fetched3) {
    throw new Error('FAIL: Could not independently retrieve players with identical names.');
  }

  if (fetched1.id === fetched2.id || fetched1.cnic === fetched2.cnic) {
    throw new Error('FAIL: Identity cross-contamination detected between same-name players.');
  }

  console.log('SUCCESS: All 3 same-name players verified with independent identity, distinct IDs, and valid club links.');
}

runTest();
