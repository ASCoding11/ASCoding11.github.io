# adminkey.js

`e63334287a3deaa3/adminkey.js` · [All notes](../../README.md)

the admin key. `window.BackRoomAdminKey = {pub, wrapped, salt, iv}`: `pub` is an ECDH P-256 public key (JWK), and
`wrapped` is its private key (PKCS#8) encrypted with AES-GCM (`iv`) under a key from PBKDF2-SHA256 of
`<admin number>:<admin password>` with the random `salt` and 600,000 iterations. The private key itself is not in
the repo in any other form. `window.BackRoomSeal(obj)` seals an object to `pub` the same way `social.js` seals
private messages (a fresh ECDH key pair per entry, AES-GCM), giving `1.<ephemeral public key>.<iv>.<ciphertext>` in
base64. `social.js` and `feedback.js` load the file the first time they seal something. To change the codes,
generate a new key pair and wrapped key with a small script (Node's or the browser's Web Crypto) and replace the
object; anything sealed before can then only be opened with the old file and the old codes.
