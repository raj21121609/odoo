import { query } from '../../../lib/db';
import { hashPassword } from '../../../lib/auth';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  const { email, otp, newPassword } = req.body;

  try {
    // Verify OTP
    const otpRecords = await query(
      'SELECT * FROM otp_verification WHERE email = ? AND opt = ? AND used = FALSE AND expires_at > NOW() ORDER BY created_at DESC LIMIT 1',
      [email, otp]
    );

    if (otpRecords.length === 0) {
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }

    // Mark OTP as used
    await query(
      'UPDATE otp_verification SET used = TRUE WHERE id = ?',
      [otpRecords[0].id]
    );

    // Hash new password and update user
    const hashedPassword = await hashPassword(newPassword);
    await query(
      'UPDATE users SET password = ? WHERE email = ?',
      [hashedPassword, email]
    );

    res.status(200).json({ message: 'Password reset successfully' });
  } catch (error) {
    console.error('Error resetting password:', error);
    res.status(500).json({ message: 'Error resetting password' });
  }
}