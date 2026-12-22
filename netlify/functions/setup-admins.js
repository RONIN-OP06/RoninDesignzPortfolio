/**
 * Setup admin accounts in the database (Netlify Blobs).
 * Idempotent: purges any existing record(s) for each admin email, then creates a
 * fresh account with a new random-id token.
 */

import '../_shared/env-loader.js';
import { connectLambda } from "@netlify/blobs";
import { initializeDatabase, getMemberByEmail, createMember, updateMember, deleteMembersByEmail } from './utils/database.js';
import bcrypt from 'bcryptjs';
import { successResponse, errorResponse, handleOptions, handleMethodNotAllowed } from './utils/response.js';

// Admin accounts - these must exist in the database
const ADMIN_ACCOUNTS = [
  {
    email: 'roninsyoutub123@gmail.com',
    password: process.env.ADMIN_PASSWORD,
    name: 'Admin User 1'
  },
  {
    email: 'ronindesignz123@gmail.com',
    password: process.env.ADMIN_PASSWORD,
    name: 'Admin User 2'
  }
];

export const handler = async (event, context) => {
  // Bootstrap Netlify Blobs for this classic (Lambda-compatible) function.
  try { connectLambda(event); } catch (e) { /* Blobs env unavailable */ }
  if (event.httpMethod === 'OPTIONS') {
    return handleOptions();
  }

  if (event.httpMethod !== 'POST') {
    return handleMethodNotAllowed(['POST']);
  }

  // The password lives only in Netlify's ADMIN_PASSWORD setting, never in this file (the repo is public).
  // Without it this endpoint does nothing, so a stranger cannot reset the admin accounts.
  if ((process.env.ADMIN_PASSWORD || '').length < 14) {
    return errorResponse('Admin setup is switched off', 403);
  }


  try {
    // Initialize database
    await initializeDatabase();

    const results = [];

    for (const admin of ADMIN_ACCOUNTS) {
      const emailLower = admin.email.toLowerCase().trim();
      const hashedPassword = await bcrypt.hash(admin.password, 10);
      const existing = await getMemberByEmail(emailLower);

      if (existing && !String(existing.id).includes('@')) {
        // Proper random-id account already exists: just refresh password/name and
        // KEEP its secret token id (lag-safe — no delete/create race).
        await updateMember(existing.id, { password: hashedPassword, name: admin.name });
        results.push({ email: admin.email, action: 'updated' });
        console.log(`[SETUP] Updated admin: ${admin.email}`);
      } else {
        // No account, or a legacy email-keyed one: purge any legacy record, then
        // create a fresh account with a new random-id (secret) token.
        if (existing) await deleteMembersByEmail(emailLower);
        await createMember({ email: emailLower, password: hashedPassword, name: admin.name });
        results.push({ email: admin.email, action: 'created' });
        console.log(`[SETUP] Created admin: ${admin.email}`);
      }
    }

    return successResponse(
      {
        message: 'Admin accounts setup complete',
        results
      },
      'Admin accounts configured successfully'
    );
  } catch (error) {
    console.error('[SETUP ERROR]', error);
    return errorResponse('Failed to setup admin accounts', 500, error);
  }
};
