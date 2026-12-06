// Returns Mr. Distort's Twitch follower count as JSON: {"followers": 511}.
// Needs TWITCH_CLIENT_ID and TWITCH_CLIENT_SECRET set in Netlify (Site configuration > Environment variables).
const LOGIN = 'mrdistort';

exports.handler = async () => {
  const id = process.env.TWITCH_CLIENT_ID;
  const secret = process.env.TWITCH_CLIENT_SECRET;
  const json = (status, body, cache) => ({
    statusCode: status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': cache || 'no-store' },
    body: JSON.stringify(body)
  });
  if (!id || !secret) return json(503, { error: 'Twitch keys are not set' });
  try {
    const tok = await fetch('https://id.twitch.tv/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ client_id: id, client_secret: secret, grant_type: 'client_credentials' })
    }).then(r => r.json());
    if (!tok.access_token) throw new Error('No token');
    const h = { 'Client-Id': id, Authorization: 'Bearer ' + tok.access_token };
    const user = await fetch('https://api.twitch.tv/helix/users?login=' + LOGIN, { headers: h }).then(r => r.json());
    const uid = user.data && user.data[0] && user.data[0].id;
    if (!uid) throw new Error('User not found');
    const f = await fetch('https://api.twitch.tv/helix/channels/followers?first=1&broadcaster_id=' + uid, { headers: h }).then(r => r.json());
    if (typeof f.total !== 'number') throw new Error('No total');
    // Cache for an hour at the edge so Twitch isn't asked on every page view.
    return json(200, { followers: f.total }, 'public, max-age=300, s-maxage=3600');
  } catch (e) {
    return json(502, { error: 'Could not reach Twitch' });
  }
};
