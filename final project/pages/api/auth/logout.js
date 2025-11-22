export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  // In a real app, you might want to blacklist the token
  // For now, we'll just return success since JWT is stateless
  res.status(200).json({ message: 'Logged out successfully' });
}