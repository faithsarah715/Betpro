import { listAllOdds, applyOddsUpdate, getChangeLog } from '../services/oddsService.js';

export async function getOdds(req, res) {
  try {
    const matches = await listAllOdds();
    return res.json({ success: true, matches });
  } catch (err) {
    console.error('[getOdds]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
}

export async function updateOdds(req, res) {
  try {
    const matchId   = req.params.matchId;
    const changedBy = 'admin';
    const result    = await applyOddsUpdate(matchId, req.body || {}, changedBy);

    if (!result.success) {
      return res.status(result.code || 400).json({ success: false, message: result.message });
    }

    return res.json(result);
  } catch (err) {
    console.error('[updateOdds]', err.message);
    return res.status(500).json({ success: false, message: 'Server error during odds update.' });
  }
}

export async function getLog(req, res) {
  try {
    const matchId = req.params.matchId || null;
    const limit   = Math.min(Number(req.query.limit) || 50, 200);
    const logs    = await getChangeLog({ matchId, limit });
    return res.json({ success: true, logs });
  } catch (err) {
    console.error('[getLog]', err.message);
    return res.status(500).json({ success: false, message: 'Server error.' });
  }
}
