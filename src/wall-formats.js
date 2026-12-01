// The eight scoreboards on the wall.
import { F } from './scoring.js';
export const LEAD16 = { to: 16, by: 16, unit: 'point' };
export const WALL = [['Tennis, best of 5', F.tennisBo5], ['Tennis, best of 3', F.tennisBo3], ['No-ad tennis, match tiebreak', F.noAdBo3], ['Volleyball', F.vbBo5],
  ['Table tennis, best of 7', F.ttBo7], ['Badminton, games to 21', F.badmintonBo3], ['Badminton, games to 15', F.badminton15Bo3], ['Lead by 16 points', LEAD16]].map(([name, f]) => ({ name, f }));
