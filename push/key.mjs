// Pipe directly to wrangler secret put VAPID. Never write this output to source or a log.
if (process.stdout.isTTY) throw new Error('Pipe the key to the secret store')
const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, [
  'sign',
  'verify',
])
const privateKey = (await crypto.subtle.exportKey('jwk', pair.privateKey)).d
const publicKey = Buffer.from(await crypto.subtle.exportKey('raw', pair.publicKey)).toString('base64url')
process.stdout.write(JSON.stringify({ publicKey, privateKey }))
