// lib/auth.js
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { query } from './db'; // Add this import

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-key-change-in-production';

export async function hashPassword(password) {
  try {
    return await bcrypt.hash(password, 12);
  } catch (error) {
    console.error('Password hashing error:', error);
    throw new Error('Could not hash password');
  }
}

export async function verifyPassword(password, hashedPassword) {
  try {
    return await bcrypt.compare(password, hashedPassword);
  } catch (error) {
    console.error('Password verification error:', error);
    return false;
  }
}

export function generateToken(userId) {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    console.error('Token verification error:', error);
    return null;
  }
}

export async function getUserFromToken(token) {
  const decoded = verifyToken(token);
  if (!decoded) return null;
  
  try {
    const users = await query(
      'SELECT id, email, name, role FROM users WHERE id = ?',
      [decoded.userId]
    );
    return users[0] || null;
  } catch (error) {
    console.error('Get user from token error:', error);
    return null;
  }
}