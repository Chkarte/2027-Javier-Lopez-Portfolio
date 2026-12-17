/**
 * Phase 0 Security Specification Test Suite (Dirty Dozen Payloads)
 * Verifies every adversarial payload against firestore.rules invariants.
 * Designed for execution with @firebase/rules-unit-testing against the Firestore Emulator.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  actor: 'anonymous' | 'nonAdminVerified' | 'spoofedAdminUnverified' | 'adminVerified';
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Project Creation',
    actor: 'anonymous',
    operation: 'create',
    path: 'projects/hack-1',
    payload: {
      cardTitle: 'HACKED',
      modalTitle: 'Hacked',
      caption: 'Attack',
      description: 'Unauthorized create',
      locationYear: '2027',
      coverImage: 'sskennedy-color.jpg',
      images: ['SSKENNEDY-1.jpg'],
      order: 0,
      visible: true,
      ownerId: 'anon',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Non-Admin Verified User Project Creation',
    actor: 'nonAdminVerified',
    operation: 'create',
    path: 'projects/hack-2',
    payload: {
      cardTitle: 'INTRUDER',
      modalTitle: 'Intruder',
      caption: 'Attack',
      description: 'Non-admin create attempt',
      locationYear: '2027',
      coverImage: 'sskennedy-color.jpg',
      images: ['SSKENNEDY-1.jpg'],
      order: 1,
      visible: true,
      ownerId: 'non-admin-uid',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Email Spoofing (Unverified Admin Email)',
    actor: 'spoofedAdminUnverified',
    operation: 'update',
    path: 'site/main',
    payload: {
      brandName: 'SPOOFED',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Self-Assigned Admin Escalation',
    actor: 'nonAdminVerified',
    operation: 'create',
    path: 'admins/non-admin-uid',
    payload: {
      email: 'attacker@example.com',
      role: 'admin',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Unfiltered List Query Scraping Hidden Drafts',
    actor: 'anonymous',
    operation: 'list',
    path: 'projects',
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Direct Get on Hidden Draft Project',
    actor: 'anonymous',
    operation: 'get',
    path: 'projects/draft-hidden',
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Shadow Field Injection on Project Create',
    actor: 'adminVerified',
    operation: 'create',
    path: 'projects/shadow-create',
    payload: {
      cardTitle: 'VALID',
      modalTitle: 'Valid',
      caption: 'Design',
      description: 'Valid desc',
      locationYear: 'Chile 2027',
      coverImage: 'sskennedy-color.jpg',
      images: ['SSKENNEDY-1.jpg'],
      order: 1,
      visible: true,
      ownerId: 'admin-uid',
      ghostField: true,
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Shadow Field Injection on Site Config Update',
    actor: 'adminVerified',
    operation: 'update',
    path: 'site/main',
    payload: {
      customHtml: '<script>alert(1)</script>',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Immutable ownerId Tampering on Update',
    actor: 'adminVerified',
    operation: 'update',
    path: 'projects/existing-1',
    payload: {
      ownerId: 'someone-else-uid',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Forged Client Timestamp on Create',
    actor: 'adminVerified',
    operation: 'create',
    path: 'projects/forged-time',
    payload: {
      cardTitle: 'FORGED',
      modalTitle: 'Forged',
      caption: 'Design',
      description: 'Forged timestamp',
      locationYear: '2027',
      coverImage: 'sskennedy-color.jpg',
      images: ['SSKENNEDY-1.jpg'],
      order: 2,
      visible: true,
      ownerId: 'admin-uid',
      createdAt: '2020-01-01T00:00:00Z',
      updatedAt: '2020-01-01T00:00:00Z',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Path Variable ID Poisoning (>128 chars)',
    actor: 'adminVerified',
    operation: 'create',
    path: `projects/${'a'.repeat(150)}`,
    payload: {
      cardTitle: 'LONG ID',
      modalTitle: 'Long ID',
      caption: 'Design',
      description: 'Poisoned ID',
      locationYear: '2027',
      coverImage: 'sskennedy-color.jpg',
      images: ['SSKENNEDY-1.jpg'],
      order: 3,
      visible: true,
      ownerId: 'admin-uid',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Value Poisoning (javascript: URL / SVG Media Injection)',
    actor: 'adminVerified',
    operation: 'create',
    path: 'media/bad-svg',
    payload: {
      dataUrl: 'data:image/svg+xml;base64,PHN2Zy8+',
      mimeType: 'image/svg+xml',
      fileName: 'xss.svg',
      ownerId: 'admin-uid',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
];
