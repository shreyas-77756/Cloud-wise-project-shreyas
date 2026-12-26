export default function handler(_req, res) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  return res.status(200).json({
    status: 'ok',
    roll_no: '2503201001126',
    problem: 'Problem 2: CloudWise',
    commit: process.env.VERCEL_GIT_COMMIT_SHA || 'latest',
    timestamp: new Date().toISOString(),
  });
}
