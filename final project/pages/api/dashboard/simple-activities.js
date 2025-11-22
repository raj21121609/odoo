// pages/api/dashboard/simple-activities.js
export default async function handler(req, res) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  
  if (!token) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  // Return empty array for now - we'll populate this later
  const emptyActivities = [];
  
  res.status(200).json(emptyActivities);
}